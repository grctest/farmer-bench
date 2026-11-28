# Step 1 — Flag vague names

Four previously flagged names were re-checked against current source; all four still reproduce. [source-verified]

| ID | Location | Vague name | Role at declaration |
|---|---|---|---|
| N-01 | `runner/dispatcher.ts:619` | `ok: boolean` | chooses the success/failure `ToolEnvelope` arm |
| N-02 | `engine/coop-system.ts:562` | `active: boolean` | means "domain active", not generic activity |
| N-03 | `catalog/loader.ts:164` | `const info` | an `fs.Stats` used only for `mtimeMs` / `size` |
| N-04 | `runner/dispatcher.ts` | 39 `result`/`data`/`value` locals | e.g. `stripUndefinedValues(value)` at `:779`, `invokeTool(...).then((result)…)` at `:841` |

Prompt-named effect/predicate functions (`scoreFarmRun`, `assertStateInvariants`, `buildObservation`, `navSnapshot`, `isSuccessfulEnvelope`, `isFailedEnvelope`) were checked and are already self-descriptive — they are **not** vague-name candidates. [source-verified]

No rename was applied; the project vocabulary in `lat.md/glossary.md` (`cents`, `pct`, `days`, code-unit ordering) remains the naming authority. [committed-artifact]
