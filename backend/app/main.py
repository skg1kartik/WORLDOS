from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Optional
from fastapi import FastAPI, Depends, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlmodel import SQLModel, Session, create_engine, select
from .config import DATABASE_URL, CORS_ORIGINS
from .models import Story, Snapshot
from .seed import seed
from .providers.rss import ingest
from .providers.markets import get_market_quotes

connect_args={"check_same_thread":False} if DATABASE_URL.startswith("sqlite") else {}
engine=create_engine(DATABASE_URL,connect_args=connect_args)
def get_session():
    with Session(engine) as session: yield session

@asynccontextmanager
async def lifespan(app: FastAPI):
    SQLModel.metadata.create_all(engine)
    with Session(engine) as s: seed(s)
    yield

app=FastAPI(title="WORLDOS API",version="0.1.0",description="Global progress intelligence API",lifespan=lifespan)
app.add_middleware(CORSMiddleware,allow_origins=CORS_ORIGINS,allow_credentials=True,allow_methods=["*"],allow_headers=["*"])

@app.get("/api/health")
def health(): return {"status":"operational","service":"WORLDOS API","timestamp":datetime.now(timezone.utc)}

@app.get("/api/overview")
def overview(session:Session=Depends(get_session)):
    stories=session.exec(select(Story).order_by(Story.published_at.desc()).limit(100)).all()
    return {"updated_at":datetime.now(timezone.utc),"story_count":len(stories),
      "demo_mode":any(x.is_demo for x in stories),"categories":["AI & Technology","Semiconductors","Computer Science","Cybersecurity","Science","Space","Climate & Energy","World & Economy"],
      "stories":stories[:5]}

@app.get("/api/stories")
def list_stories(category:Optional[str]=None,q:Optional[str]=None,limit:int=Query(30,ge=1,le=100),session:Session=Depends(get_session)):
    stmt=select(Story).order_by(Story.published_at.desc())
    if category and category!="All": stmt=stmt.where(Story.category==category)
    rows=session.exec(stmt).all()
    if q:
        q=q.lower()
        rows=[r for r in rows if q in r.title.lower() or q in r.summary.lower() or q in r.tags.lower()]
    return rows[:limit]

@app.get("/api/snapshots")
def snapshots(field:Optional[str]=None,session:Session=Depends(get_session)):
    stmt=select(Snapshot).order_by(Snapshot.recorded_at)
    if field: stmt=stmt.where(Snapshot.field==field)
    return session.exec(stmt).all()

@app.get("/api/compare")
def compare(field:str,from_date:str,to_date:str,session:Session=Depends(get_session)):
    rows=session.exec(select(Snapshot).where(Snapshot.field==field).order_by(Snapshot.recorded_at)).all()
    start=datetime.fromisoformat(from_date.replace("Z","+00:00"))
    end=datetime.fromisoformat(to_date.replace("Z","+00:00"))
    before=[r for r in rows if r.recorded_at.replace(tzinfo=timezone.utc)>=start]
    after=[r for r in rows if r.recorded_at.replace(tzinfo=timezone.utc)<=end]
    if not before or not after: return {"field":field,"available":False,"message":"No observations for this date range."}
    a,b=before[0],after[-1]
    return {"field":field,"metric":a.metric,"from_value":a.value,"to_value":b.value,
      "change":round(b.value-a.value,2),"change_percent":round((b.value-a.value)/a.value*100,2) if a.value else None,
      "unit":a.unit,"demo":a.is_demo}

@app.post("/api/ingest/rss")
def ingest_rss(session:Session=Depends(get_session)):
    return {"added":ingest(session),"timestamp":datetime.now(timezone.utc)}

@app.get("/api/markets")
def markets(): return get_market_quotes()
