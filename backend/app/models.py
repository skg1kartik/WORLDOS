from datetime import datetime, timezone
from typing import Optional
from sqlmodel import SQLModel, Field

class Story(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    title: str
    summary: str
    category: str
    source: str
    source_url: str
    published_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    importance: int = 3
    is_demo: bool = True
    tags: str = ""

class Snapshot(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    field: str
    metric: str
    value: float
    unit: str = ""
    recorded_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    source: str = "WORLDOS sample dataset"
    is_demo: bool = True
