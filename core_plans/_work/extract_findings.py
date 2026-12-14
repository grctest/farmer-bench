import re, os, json, glob, collections

SEV = ("Critical","High","Medium","Low","Info")
SEV_RE = re.compile(r"\b(Critical|High|Medium|Low|Info)\b", re.I)
NONSEV_SECTIONS = re.compile(
    r"^(summary|counts?|verdict|overall verdict|stage verdict summary|severity summary|"
    r"resolved since prior audit|resolved|notes?( \(not findings\))?|non-findings.*|"
    "verified strengths.*|prior-run reconciliation|enhancement.*|open findings.*|new findings.*|"
    r"fixes?|recommendations?|deliverables?|evidence|methodology)\b", re.I)
ID_RE = re.compile(r"^(?:[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*-\d+|[HMLCI]\d+)\b")

rows=[]
malformed=[]
for f in sorted(glob.glob("prompt_results/**/findings-and-fixes.md", recursive=True)):
    parts=f.split("/")
    if "_rerun" in parts: continue
    rel=os.path.join(*parts[1:-1])  # strip prompt_results/ and filename
    fam=parts[1]
    grp=parts[2] if len(parts)>3 else fam
    cur=None
    n=0
    lines=open(f, errors="ignore").read().splitlines()
    i=0
    while i < len(lines):
        line=lines[i]; i+=1
        m=re.match(r"^(#{2,3})\s+(.+?)\s*$", line)
        if not m: continue
        depth=len(m.group(1)); text=m.group(2).strip()
        plain=re.sub(r"[`*_]","",text)
        # severity section heading?
        if depth<=2 and re.match(r"^(Critical|High|Medium|Low|Info)( findings?)?$", plain, re.I):
            cur=plain.split()[0].capitalize(); continue
        if NONSEV_SECTIONS.match(plain):
            cur=None; continue
        # candidate finding heading
        sm=SEV_RE.search(plain)
        sev=None
        mid = re.search(r"(?:^|\s)[-–(]\s*(Critical|High|Medium|Low|Info)\s*(?:[-–)]|$)", plain, re.I)
        if sm and (plain.lower().startswith(tuple(s.lower() for s in SEV)) or mid):
            sev=(mid.group(1) if mid else sm.group(1)).capitalize()
        if sev is None:
            # look ahead in body until next heading for a Severity marker
            body=[]
            j=i
            while j < len(lines) and not re.match(r"^#{2,3}\s", lines[j]):
                body.append(lines[j]); j+=1
            bm=re.search(r"Severity\**\s*[:=]?\s*\**\s*(Critical|High|Medium|Low|Info)", "\n".join(body), re.I)
            if bm: sev=bm.group(1).capitalize()
            else:
                tm=re.search(r"\b(CRITICAL|HIGH|MEDIUM|LOW|INFO)\b", title)
                if tm: sev=tm.group(1).capitalize()
                elif re.match(r"^(Critical|High|Medium|Low|Info)\b", title, re.I): sev=title.split()[0].capitalize()
                else: sev=cur or "Unspecified"
        # id
        idm=ID_RE.match(plain)
        fid=idm.group(0) if idm else ""
        title=plain
        if fid:
            title=plain[len(fid):].strip(" -–:")
        elif re.match(r"^[HMLCI]\d+[.\s]", plain):
            title=re.sub(r"^[HMLCI]\d+[.\s-]*","",plain)
        rows.append({"audit":rel,"family":fam,"group":grp,"severity":sev,"id":fid or f"S{n+1}","title":title[:300]})
        n+=1
    if n==0: malformed.append(rel)

with open("core_plans/_work/findings_index.jsonl","w") as out:
    for r in rows: out.write(json.dumps(r)+"\n")
print("findings:", len(rows))
print("audits with findings:", len({r['audit'] for r in rows}), "of", len(glob.glob('prompt_results/**/findings-and-fixes.md', recursive=True)))
print(collections.Counter(r['severity'] for r in rows))
print("no findings extracted from:", len(malformed))
for m in malformed[:10]: print("  ", m)
