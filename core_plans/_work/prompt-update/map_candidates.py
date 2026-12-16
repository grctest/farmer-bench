import os, re, glob, json, collections
# current headings with hierarchy
current = []   # (file, hier, name)
for f in glob.glob("lat.md/*.md"):
    name=os.path.relpath(f,"lat.md"); stack=[]
    for line in open(f, encoding="utf-8"):
        m=re.match(r"^(#{1,6})\s+(.*?)\s*$", line)
        if not m: continue
        d=len(m.group(1)); t=m.group(2).strip()
        stack=stack[:d-1]+[t]
        current.append((name, "#".join(stack), t))
STOP=set("the a an and or of for to in on with from by is are be as at current implemented state".split())
def words(s): return {w.lower() for w in re.findall(r"[A-Za-z0-9_.-]+", s)} - STOP
unres=json.load(open("core_plans/_work/prompt-update/unresolved.json"))
for ref in unres:
    if any(x in ref for x in ("agent-readiness.md","remediation-state.md","code-quality-improvements.md","navigation.md")) and "#" not in ref:
        continue
    frag = ref.split("#",1)[1].replace("#"," ") if "#" in ref else ""
    q = words(frag)
    scored=[]
    for (f,h,t) in current:
        sc=len(q & words(t))
        if sc: scored.append((sc,f,h))
    scored.sort(reverse=True)
    print(f"\n## {ref}")
    for sc,f,h in scored[:4]:
        print(f"   {sc:2d}  lat.md/{f}#{h}")
