import json, os, collections
q=json.load(open("prompt_results/_rerun/queue.json"))
done=set()
if os.path.exists("prompt_results/_rerun/completed.log"):
    for line in open("prompt_results/_rerun/completed.log"):
        if line.startswith("DONE "):
            t=line.strip()[5:].rstrip("/")
            t=t.replace("/workspace/farmer-bench/","")
            done.add(t)
def is_done(t): return t.rstrip("/") in done
rem=[i for i in q if not is_done(i["target"])]
print("remaining",len(rem),"of",len(q))
g=collections.OrderedDict()
for i in rem:
    key=i["prompt"].split("/")[1] if i["prompt"].startswith("prompts/") else i["category"]
    parts=i["prompt"].split("/")
    if len(parts)>3 and parts[1] in ("consequences","extra-prompts"):
        key=parts[1]+"/"+parts[2]
    g.setdefault(key,[]).append(i["prompt"])
for k,v in g.items():
    print(f"{k}: {len(v)}")
