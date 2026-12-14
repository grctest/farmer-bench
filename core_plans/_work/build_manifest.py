import os, json, glob, re, collections
# collect audit dirs that have findings-and-fixes.md
audits=[]
for f in glob.glob("prompt_results/**/findings-and-fixes.md", recursive=True):
    d=os.path.dirname(f)
    if "_rerun" in d.split(os.sep): continue
    audits.append(d[len("prompt_results/"):])
# dedupe by slug: keep newest findings file per slug
best={}
for a in audits:
    slug=re.sub(r"^\d+-","",a.split("/")[-1])
    key=(a.split("/")[0], a.split("/")[1] if len(a.split("/"))>2 else "", slug)
    m=os.path.getmtime("prompt_results/"+a+"/findings-and-fixes.md")
    if key not in best or m>best[key][0]: best[key]=(m,a)
audits=sorted(v[1] for v in best.values())
print("deduped audits:", len(audits))
groups=collections.defaultdict(list)
for a in audits:
    parts=a.split("/")
    if parts[0]=="entity-readiness": g=parts[1]
    elif parts[0]=="consequences": g="cons-"+parts[1]
    elif parts[0]=="agent-extra-readiness": g="extra-"+parts[1]
    elif parts[0]=="agent-readiness-v6": g="scenario"
    elif parts[0]=="agent-sales-readiness-v2": g="sales"
    elif parts[0]=="agent-environmental-readiness-v2": g="env"
    elif parts[0]=="testing-readiness": g="testing"
    else: g=parts[0]
    groups[g].append(a)
for k in sorted(groups): print(f"{k:22s} {len(groups[k])}")
json.dump({k:v for k,v in groups.items()}, open("core_plans/_work/audits_by_group.json","w"), indent=0)
