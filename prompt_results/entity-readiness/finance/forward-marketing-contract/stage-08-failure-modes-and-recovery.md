# Stage 08 — Failure modes and recovery

Verify forged price, missed delivery, duplicate settlement and blocked sale are non-destructive. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Forged price | engine-set price; caller keys rejected | source-verified | safe |
| Missed notice | FWD-03 fix required for cross-year delivery | source-verified | friction |
| Duplicate settle | second settle rejected | source-verified | safe |
| Blocked sale | lien/covenant gates | source-verified | safe |

## End-to-end trace

- **Exposed**: rejection codes
- **Reachable**: guards reachable
- **Executed**: synchronous
- **Effective**: no mutation
- **Observable**: specific codes
- **Settled / durable**: no mint
- **Repeatable**: retry after cure

## Verdict

Partially functional (FWD-03 disclosure). Finding: FWD-03 (open).
