import os, json, glob
root="/workspace/farmer-bench"
families=["consequences","environmental-prompts","extra-prompts","plan-prompt","sales-prompts","scenario-prompts","testing_prompts"]
# files the other session owns (uncommitted edits) are excluded
contended={
 "prompts/extra-prompts/interaction/04-owner-hours-income-farmer.md",
 "prompts/testing_prompts/04-worker-illness-reassignment-farmer.md",
}
files=[]
for fam in families:
    for f in sorted(glob.glob(f"prompts/{fam}/**/*.md", recursive=True)):
        if os.path.basename(f)=="README.md": continue
        if f in contended: continue
        files.append(f)
chunks=[]
size=12
for i in range(0,len(files),size):
    chunks.append({"id":f"PU{len(chunks)+1:02d}","files":files[i:i+size]})
json.dump({"generatedFrom":len(files),"chunks":chunks}, open("core_plans/_work/prompt-update/chunks.json","w"), indent=0)
print(len(files),"files;",len(chunks),"chunks")
