# Step 5 — Link continuity

`lat check` resolves every existing wiki link and source-symbol link; the two resolved claims added no new links that could dangle, and the narrow `[[src/farmbench/cli/commands/run.ts#persistScoredRun]]` link in `remediation-state.md:19` resolves today. [runtime-probed / source-verified]

## Proposed edits and their link impact

- D-03 rewrite of `lat.md/testing-readiness.md` removes only plain-code-path references (`testing-readiness/README.md`, etc.), not wiki links. The remaining wiki links — `[[agent-readiness]]`, `[[simulation]]`, `[[tools]]`, `[[scheduler]]`, `[[architecture]]`, `[[events-markets]]`, `[[spatial-realism]]`, and the narrow `engine/events.ts` symbol links — stay unchanged. [source-verified]
- `lat.md/navigation.md` needs no update: no subsystem was renamed or moved by the landed fixes. [source-verified]
- Gate findings D-05/D-06 are code/config changes owned by other refactors; this audit proposes no doc link changes for them.
