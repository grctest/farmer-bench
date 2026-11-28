# Step 3 — Rewrite stale claims

## Resolved since prior audit — no rewrite needed

- **V10.** `lat.md/design-decisions.md:57` already states the conditional exactly as implemented. The prior D-01 rewrite is landed; do not re-edit. [source-verified]
- **`persistScoredRun`.** `lat.md/remediation-state.md:19,21` now documents the scored-driver persistence and its warn-only failure semantics with a narrow `[[src/…#persistScoredRun]]` link. The prior D-02 rewrite is landed. [source-verified]

## Still stale — proposed rewrite

`lat.md/testing-readiness.md:5` and `:9` describe audit folders, prompt counts and output paths (`testing-readiness/README.md`, `testing_prompts/README.md`, `prompts/testing_prompts/README.md`, `prompt_results/testing-readiness/<test>/`). Per `AGENTS.md`, `lat.md/` is a snapshot of implemented state, not a journal or proposal inventory. [source-verified]

**Proposed (not applied):** replace those two paragraphs with a short implemented-state paragraph that keeps the source-verified guard facts at `:17` and `:23` — notably that `engine/events.ts#scoreEventResponse` is advisory and its score is never folded into the scored outcome — and drops folder paths and counts. Keep section headings only where content remains; update `lat.md/lat.md` if a topic is renamed. Do not edit the audit folders themselves.

## Accurate — preserve

`README.md:3-7,33,48` caveats remain truthful; no rewrite. [source-verified]
