import json, os, collections, re

root = "/workspace/farmer-bench"
out = os.path.join(root, "gameplay_ux_reports/_rerun/partials")
os.makedirs(os.path.join(out, "groups"), exist_ok=True)

d = json.load(open(os.path.join(root, "gameplay_ux_reports/LEDGER.json")))
partials = [e for e in d["entries"] if e["verdict"] == "Partially supported"]

def cat(path):
    parts = path.split("/")
    if parts[0] == "plan-prompt":
        return parts[1].split("-")[0]
    return parts[0]

def group_for(path):
    parts = path.split("/")
    c = cat(path)
    if c == "consequences":
        return "01-consequence-chains"
    if c == "environmental-prompts":
        return "02-weather-water-environment"
    if c == "extra-prompts":
        sub = parts[1]
        if sub in ("observability", "operations", "spatial"):
            return "03-observability-operations-spatial"
        return "04-information-integrity-interaction-validity"
    if c == "sales-prompts":
        return "13-sales-and-markets"
    if c == "testing_prompts":
        return "16-testing-probes"
    if c == "scenario-prompts":
        name = parts[-1].lower()
        business = ["finance","liquidity","tax","insurance","lender","loan","contract","market","price","elevator","coop","tenant","lease","hiring","crew","delegator","records","logbook","compliance","security","fuel","maintenance","power","automation","diversified","adaptive","risk","reputation","agritourism","hunting","marketing","auction","process","account","verification","acreage","spray-ticket","fuel","inventory","custom-hire","machinery"]
        livestock = ["chicken","cow","swine","pork","sheep","lamb","beef","feedlot","dairy","herd","milk","colostrum","breeding","genetics","ration","welfare","mineral","weaning","graze","pasture","honey","apiary","bee","fish","aquaculture","manure","preventive","reproduction","species","feed-hazard","dairy-cull"]
        if any(k in name for k in business):
            return "15-scenario-personas-business"
        if any(k in name for k in livestock):
            return "14-scenario-personas-enterprises"
        return "14-scenario-personas-enterprises"
    if c == "animals" or c == "beneficial" or c == "wildlife":
        return "05-livestock-and-wildlife"
    if c in ("crops", "pest", "weed", "perennial"):
        return "06-crops-pests-and-perennials"
    if c in ("input", "inputs", "water", "sensor"):
        return "07-inputs-water-and-sensors"
    if c == "equipment":
        return "08-equipment-fleet"
    if c in ("automation", "infra", "infrastructure", "energy"):
        return "09-automation-infrastructure-energy"
    if c in ("workers", "contractors"):
        return "10-people-and-contractors"
    if c in ("finance", "program", "land", "competitor", "seams", "certification"):
        return "11-finance-programs-land-and-competitors"
    if c in ("processing", "manure", "logistics"):
        return "12-processing-manure-and-logistics"
    raise SystemExit("unassigned " + path)

groups = collections.defaultdict(list)
for e in partials:
    groups[group_for(e["path"])].append(e["path"])

manifest = {}
for g, members in sorted(groups.items()):
    members.sort()
    manifest[g] = members
    with open(os.path.join(out, "groups", g + ".txt"), "w") as f:
        f.write("\n".join("gameplay_ux_reports/" + m for m in members) + "\n")
json.dump(manifest, open(os.path.join(out, "manifest.json"), "w"), indent=1)

total = 0
for g, members in sorted(groups.items()):
    total += len(members)
    print(f"{len(members):4d} {g}")
print("total", total, "of", len(partials))
