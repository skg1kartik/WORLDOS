from datetime import datetime, timezone, timedelta
from sqlmodel import Session, select
from .models import Story, Snapshot

SAMPLE_STORIES = [
("New reasoning models push the frontier of AI agents","Research teams are testing systems that can plan, use tools and complete longer multi-step workflows. Track verified releases and independent evaluations as they emerge.","AI & Technology","Research Desk","https://www.technologyreview.com/",5,"agents,reasoning,models"),
("Advanced packaging becomes a strategic bottleneck for AI chips","Chipmakers are investing in packaging capacity as demand for high-bandwidth memory and accelerator systems grows.","Semiconductors","Industry Brief","https://www.semiconductors.org/",5,"GPU,semiconductors,HBM"),
("Open-source developer tools accelerate local AI workflows","A growing ecosystem of smaller models and local inference tools is changing how developers prototype and deploy AI applications.","Computer Science","Hacker News","https://news.ycombinator.com/",4,"open-source,developers,LLM"),
("New Earth-observation data helps monitor climate patterns","Satellite observations and improved models are expanding how researchers track land, oceans and atmospheric change.","Climate & Energy","NASA","https://www.nasa.gov/",4,"climate,satellites,data"),
("Quantum error correction remains a central research milestone","Recent research continues to focus on reducing logical error rates and making useful fault-tolerant systems practical.","Science","Science Desk","https://www.sciencedaily.com/",3,"quantum,physics,research"),
("Global data-centre demand reshapes energy planning","Utilities and technology companies are evaluating grid capacity, cooling and low-carbon power for compute-intensive infrastructure.","World & Economy","Energy Brief","https://www.iea.org/",4,"energy,datacentres,economy"),
("Reusable launch systems continue to lower barriers to orbit","Commercial launch providers are working to increase cadence, reliability and payload capacity for satellite and science missions.","Space","Space Desk","https://www.nasa.gov/",3,"space,launch,engineering"),
("Cybersecurity teams adapt to AI-assisted threats","Security researchers are examining how generative systems affect vulnerability discovery, phishing and defensive operations.","Cybersecurity","Security Desk","https://www.cisa.gov/",4,"security,AI,cyber"),
]
def seed(session: Session):
    if session.exec(select(Story)).first(): return
    now=datetime.now(timezone.utc)
    for i,s in enumerate(SAMPLE_STORIES):
        session.add(Story(title=s[0],summary=s[1],category=s[2],source=s[3],source_url=s[4],
                          published_at=now-timedelta(hours=i*3),importance=s[5],is_demo=True,tags=s[6]))
    # Illustrative history: values are sample indices, not live measurements.
    metrics = {
      ("AI & Technology","Model capability index","index"):[22,27,31,38,43,49,56,63,69,75,82,88],
      ("Semiconductors","Compute demand index","index"):[18,21,25,29,34,39,45,51,58,64,71,79],
      ("Climate & Energy","Renewables share index","index"):[20,22,24,27,30,34,38,42,46,51,56,61],
      ("Space","Launch cadence index","index"):[12,14,17,20,24,29,34,40,46,53,60,68],
    }
    for (field,metric,unit), vals in metrics.items():
        for j,v in enumerate(vals):
            session.add(Snapshot(field=field,metric=metric,value=v,unit=unit,
              recorded_at=now-timedelta(days=(11-j)*30),source="WORLDOS illustrative sample",is_demo=True))
    session.commit()
