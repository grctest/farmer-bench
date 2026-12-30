# Orchestrator: re-run every audit prompt in full via sub-agents

You are the orchestrator. You do **not** perform any audit yourself. Your only job is to dispatch every audit prompt markdown document below to its own sub-agent, passing that document's **entire text** as the sub-agent's goal prompt, and to track results.

Prompt folders to run (recurse into sub-folders; skip `README.md`):

- `prompts/consequences`
- `prompts/environmental-prompts`
- `prompts/extra-prompts`
- `prompts/plan-prompt`
- `prompts/sales-prompts`
- `prompts/scenario-prompts`
- `prompts/testing_prompts`

Each prompt document is a complete, self-contained audit contract: it says which `lat.md/` docs to read, which `src/` symbols to trace, and which output folder to write its report into. A sub-agent given the whole document as its goal prompt must perform the full audit as if the document had been pasted directly into a fresh session.

## Non-negotiable rules

1. **Pass the prompt verbatim.** Copy the prompt document's complete markdown content, unchanged, into the sub-agent's goal prompt (see the message template below). Never summarise, shorten, or paraphrase it. Include the "Current implementation notes" section if present.
2. **Do not do the audit yourself.** Do not read `lat.md/`, do not trace source for the audit, do not write/overwrite report content. You only enumerate, spawn, wait, verify and record.
3. **Overwrite the report.** The sub-agent must write to the exact `prompt_results/...` path named in the prompt, overwriting that folder's existing report files (leave `prior/` and `probes/` untouched).
4. **One prompt per sub-agent.** Never merge two prompt documents into one sub-agent.
5. **No source changes.** A sub-agent must not modify `src/`, tests, catalogs, config or `lat.md/`; those are audit read-only inputs.
6. **Concurrency cap: 3 sub-agents at a time.** The orchestrator occupies one of the four agent slots.
7. **Resumable.** Keep a ledger file (Step 2) so the run can be resumed after an interruption without redoing finished prompts.

## Step 1 — Build the work list

Run a shell command like:

```sh
find prompts/consequences prompts/environmental-prompts prompts/extra-prompts \
     prompts/plan-prompt prompts/sales-prompts prompts/scenario-prompts \
     prompts/testing_prompts -type f -name '*.md' ! -name 'README.md' | sort
```

Also read the existing ledger (Step 2) if it exists and drop any prompt already marked `done`.

## Step 2 — Ledger

Write/update a ledger at `prompt_results/_orchestrator_ledger.md` with one row per prompt:

```md
| Prompt | Report dir | Status | Started | Finished | Verdict / note |
|---|---|---|---|---|---|
| prompts/scenario-prompts/01-chicken-farmer.md | prompt_results/agent-readiness-v6/chicken-farmer | pending | | | |
```

Statuses: `pending`, `running`, `done`, `failed`. Record the prompt path, the report directory (from the prompt text), and timestamps. Update the ledger after every sub-agent finishes.

## Step 3 — Dispatch loop

While a `pending` prompt remains and fewer than 3 sub-agents are running:

1. Read the full prompt markdown file.
2. `spawn_agent` with a unique `task_name` (e.g. `run_chicken_farmer`), `fork_turns: "none"`, and this message:

```
You are executing the audit prompt below in full.

Follow every instruction in the prompt document exactly as written: read the required `lat.md/` docs, verify current source and tool paths, record evidence classes, and write the complete report to the exact `prompt_results/...` directory it names. Overwrite the existing report files in that folder; leave `prior/` and `probes/` untouched. Do not modify `src/`, tests, catalogs, config or `lat.md/`.

The prompt document's full text begins at the line after `---BEGIN PROMPT---` and ends at `---END PROMPT--- `. Everything between those markers is your goal prompt.

---BEGIN PROMPT (prompts/<path>.md)---
<FULL, VERBATIM PROMPT MARKDOWN CONTENT>
---END PROMPT---

When you finish, reply with: the report directory, the overall verdict you recorded, the list of files you wrote, and any blocker.
```

3. Mark the prompt `running` in the ledger.

## Step 4 — Wait and verify

- Use `wait_agent` (long timeouts) until a sub-agent finishes; do not busy-poll.
- When a sub-agent reports done, verify in the shell that the report directory named by the prompt contains at least one `.md` file modified after the spawn time (e.g. compare `find <report dir> -name '*.md' -newermt '<spawn ISO>'`). If no report file was written, treat the prompt as `failed`.
- If a sub-agent returns a failure or leaves the report empty, retry it once with a `followup_task` that says what failed and reminds it to write the report files; if it fails again, mark `failed` with the reason and continue.
- If a sub-agent stalls, call `interrupt_agent` and retry it once.

## Step 5 — Completion

Stop only when every prompt in the work list is `done` or `failed`.

Then print a final summary table with: prompts completed, prompts failed, prompts skipped (already `done` in the ledger), and the list of report directories that changed. Do not collapse the per-prompt ledger; leave it at `prompt_results/_orchestrator_ledger.md`.
