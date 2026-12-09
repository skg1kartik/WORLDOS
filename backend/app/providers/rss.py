import feedparser
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from sqlmodel import Session, select
from ..models import Story
from ..config import RSS_FEEDS

def ingest(session: Session):
    added=0
    for feed in RSS_FEEDS:
        parsed=feedparser.parse(feed["url"])
        for item in parsed.entries[:15]:
            url=item.get("link","")
            if not url or session.exec(select(Story).where(Story.source_url==url)).first(): continue
            raw=item.get("published_parsed")
            published=datetime(*raw[:6],tzinfo=timezone.utc) if raw else datetime.now(timezone.utc)
            summary=item.get("summary","")
            import re
            summary=re.sub("<[^>]+>"," ",summary)[:700]
            session.add(Story(title=item.get("title","Untitled")[:300],summary=summary or "Open the source for details.",
              category=feed["category"],source=feed["name"],source_url=url,published_at=published,
              importance=3,is_demo=False))
            added+=1
    session.commit()
    return added
