import json, re, collections, datetime, os

root = "/workspace/farmer-bench"
reports = os.path.join(root, "gameplay_ux_reports")
q = json.load(open(os.path.join(reports, "_rerun/queue.json")))

old = json.load(open(os.path.join(reports, "LEDGER.json")))
old_by_prompt = {e["prompt"]: e for e in old["entries"]}

import subprocess
try:
    old_md = subprocess.run(["git", "-C", root, "show", "HEAD:gameplay_ux_reports/LEDGER.md"],
                            capture_output=True, text=True, check=True).stdout
except subprocess.CalledProcessError:
    old_md = open(os.path.join(reports, "LEDGER.md"), encoding="utf-8").read()

old_rows = {}
in_table = False
for line in old_md.splitlines(True):
    if line.startswith("## Non-open entries"):
        in_table = True
        continue
    if in_table and line.startswith("| ") and not line.startswith("| Report") and not line.startswith("| ---"):
        body = line.strip().strip("|").strip()
        parts = [p.strip() for p in body.split(" | ", 2)]
        if len(parts) == 3:
            old_rows[parts[0]] = parts[2]

def verdict_of(target):
    txt = open(os.path.join(root, target), encoding="utf-8").read()
    m = re.search(r"## Verdict\s*\n+(.+?)(?:\n\n|\n##)", txt, re.S)
    line = re.sub(r"[*_]", "", m.group(1).strip()) if m else ""
    for key in ["Needs core work", "Partially supported", "Not supported", "Supported"]:
        if key.lower() in line.lower():
            return key
    return "Partially supported"

status_for_verdict = {
    "Needs core work": "core-deferred",
    "Not supported": "triage",
    "Partially supported": "open",
    "Supported": "open",
}

entries = []
for i in q:
    path = os.path.relpath(os.path.join(root, i["target"]), reports)
    o = old_by_prompt[i["prompt"]]
    v = verdict_of(i["target"])
    if v == o["verdict"]:
        status = o["status"]
    else:
        status = status_for_verdict[v]
    entries.append({"path": path, "prompt": i["prompt"], "domain": o["domain"], "verdict": v, "status": status})

entries.sort(key=lambda e: e["path"])
summary = collections.Counter(e["verdict"] for e in entries)
summary.update("status:" + e["status"] for e in entries)
summary = dict(summary)
now = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%f")[:-3] + "Z"
json.dump({"generatedAt": now, "entries": entries, "summary": summary},
          open(os.path.join(reports, "LEDGER.json"), "w"), indent=2)
open(os.path.join(reports, "LEDGER.json"), "a").write("\n")

by_domain = collections.defaultdict(lambda: collections.Counter())
for e in entries:
    d = by_domain[e["domain"]]
    d["reports"] += 1
    if e["verdict"] == "Supported":
        d["supported"] += 1
    d["status:" + e["status"]] += 1

lines = ["# Gameplay UX support ledger", "",
         f"{len(entries)} reports tracked. Statuses are preserved across runs unless the verdict changes.", "",
         "## Summary", ""]
for k in sorted(summary):
    lines.append(f"- {k}: {summary[k]}")
lines += ["", "## By domain", "",
          "| Domain | Reports | Supported | In progress | Open | Triage | Core-deferred |",
          "|---|---|---|---|---|---|---|"]
for dom in sorted(by_domain):
    c = by_domain[dom]
    lines.append(f"| {dom} | {c['reports']} | {c['supported']} | {c['status:in-progress']} | {c['status:open']} | {c['status:triage']} | {c['status:core-deferred']} |")
lines += ["", "## Non-open entries", "", "| Report | Verdict | Status |", "|---|---|---|"]
for e in entries:
    if e["status"] == "open":
        continue
    cell = old_rows.get(e["path"], "")
    if not cell.startswith(e["status"]):
        cell = e["status"]
    lines.append(f"| {e['path']} | {e['verdict']} | {cell} |")
open(os.path.join(reports, "LEDGER.md"), "w", encoding="utf-8").write("\n".join(lines) + "\n")
print("entries", len(entries))
print(dict(summary))
print("non-open rows", sum(1 for e in entries if e["status"] != "open"))
