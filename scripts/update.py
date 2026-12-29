"""Run from the repository root with Python 3.9+ and curl."""
import collections, json, os, re, subprocess, tempfile
from pathlib import Path
from urllib.parse import quote

user = "4o1sobblue"
def fetch(path):
    api = not path.startswith("https://")
    url = "https://api.github.com/" + path if api else path
    args = ["curl","-fsS","--retry","2","--max-time","40"]
    if api and os.getenv("USE_GH"):
        return json.loads(subprocess.check_output(["gh","api",path]))
    raw = subprocess.check_output(args+[url]).decode()
    return json.loads(raw) if api else raw

def public(repo):
    return repo["private"] is False and re.fullmatch(r"[\w.-]+/[\w.-]+",repo["full_name"])

repos = [r for r in fetch(f"users/{user}/repos?per_page=100&sort=pushed")
         if public(r) and not r["fork"] and r["name"] != user and r["size"]]
def search(query):
    result = fetch("search/issues?sort=updated&per_page=10&q="+quote(f"is:public author:{user} "+query))
    if result["incomplete_results"]:
        raise ValueError("Incomplete search")
    return result
prs = search("is:pr")
issues = search("is:issue")
merged = search("is:pr is:merged -user:"+user)["items"]
from html import escape
links = []
seen = set()
for pr in merged:
    match = re.fullmatch(r"https://github.com/([\w.-]+/[\w.-]+)/pull/(\d+)",pr["html_url"])
    if match and match[1] not in seen:
        seen.add(match[1])
        title = escape(" ".join(pr["title"].split())[:110])
        links.append((match[0],f"{match[1]} #{match[2]} — {title}"))
commits = 0
by_language=collections.Counter()
for repo in repos:
    path = "repos/"+repo["full_name"]
    count=len(fetch(path+f"/commits?author={user}&per_page=100"))
    commits+=count
    if repo["name"] != "sample-book":
        by_language[repo["language"] or "Other"]+=count

s=fetch(f"https://github.com/users/{user}/contributions")
cells=sorted(re.findall(r'data-date="(.*?)" id="contribution-day-component-(\d)-(\d+)" data-level="(\d)"',s))
n=list(map(int,re.findall(r'>(\d+) contributions? on',s)))
if not (360<=len(cells)<=373 and len(n)==sum(l!='0' for d,r,w,l in cells)
        and n and commits and links):
    raise ValueError("Missing or inconsistent public data")
counts = {(r,w):int(n) for r,w,n in re.findall(r'for="contribution-day-component-(\d)-(\d+)"[^>]*>(\d+) contributions? on',s)}
days = [(d,counts.get((r,w),0),int(l)) for d,r,w,l in cells]
if sum(row[1] for row in days)!=sum(n):
    raise ValueError("Calendar mismatch")
reviews=fetch(f"search/issues?q=is:public+is:pr+reviewed-by:{user}")
if reviews["incomplete_results"]:
    raise ValueError("Incomplete review search")
stats=dict(totalCommitContributions=commits,totalIssueContributions=issues["total_count"],
           totalPullRequestContributions=prs["total_count"],totalPullRequestReviewContributions=reviews["total_count"],
           totalRepositoryContributions=len(repos),totalStargazerCount=sum(r["stargazers_count"] for r in repos),
           totalForkCount=sum(r["forks_count"] for r in repos),totalContributions=sum(n))
files=json.loads(subprocess.check_output(["node","scripts/render.mjs"],
    input=json.dumps(dict(stats=stats,byLanguage=by_language.most_common(),days=days)).encode()))
def picture(name,alt):
    return f'''<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/{name}-dark.svg">
  <img src="./assets/{name}-light.svg" alt="{alt}">
</picture>'''

project=next(r for r in repos if r["name"]=="slidev-addon-agent-chat")
def card(name,url,alt):
    page=fetch(url)
    image=re.search(r'property="og:image" content="(https://opengraph.githubassets.com/[a-f0-9]+/[^"]+)"',page)
    if not image or not image[1].endswith("/"+url.removeprefix("https://github.com/")):
        raise ValueError("Missing GitHub preview")
    data=subprocess.check_output(["curl","-fsS","--retry","2","--max-time","40",image[1]])
    if not data.startswith(b"\x89PNG\r\n\x1a\n") or not data.endswith(b"IEND\xaeB`\x82"):
        raise ValueError("Invalid GitHub preview")
    path=f"assets/{name}.png"
    files[path]=data
    return f'<a href="{url}"><img src="./{path}" width="400" alt="{alt}"></a>'

values=dict(city=picture('city',f'{sum(n)} contributions over {len(n)} active days'),
            skills=picture('skills','Java, Spring Boot, TypeScript, React, Astro, MySQL, Docker, AWS, Cloudflare'),
            project_card=card("project",project["html_url"],"slidev-addon-agent-chat — Slidevからコーディングエージェントと対話"),
            merged=" ".join(card(f"pr-{i}",url,alt) for i,(url,alt) in enumerate(links[:2])))
files['README.md']=Path('README.template.md').read_text().format(**values)
with tempfile.TemporaryDirectory(dir='.') as tmp:
    for path,data in files.items():
        target=Path(tmp)/Path(path).name
        target.write_bytes(data if isinstance(data,bytes) else data.encode())
        if path.endswith('.svg'):
            subprocess.run(['xmllint','--noout',target],check=True)
    for path in files:
        (Path(tmp)/Path(path).name).replace(path)
