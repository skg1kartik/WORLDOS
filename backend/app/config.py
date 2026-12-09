import os
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./worldos.db")
CORS_ORIGINS = os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")
RSS_FEEDS = [
    {"name":"Hacker News","url":"https://hnrss.org/frontpage","category":"Computer Science"},
    {"name":"MIT Technology Review","url":"https://www.technologyreview.com/feed/","category":"AI & Technology"},
    {"name":"NASA","url":"https://www.nasa.gov/feed/","category":"Space"},
    {"name":"ScienceDaily","url":"https://www.sciencedaily.com/rss/all.xml","category":"Science"},
]
