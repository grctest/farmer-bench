# Stage 10 — Failure modes and recovery

Force each guard and confirm specific, non-destructive rejection without minting cash. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Caller price | sale handlers reject/ignore price args | source-verified | safe |
| Wrong-crop bushel | `bushelOnlyLotBlock` at florist channels | source-verified | safe |
| Labour no hours | unbound work order posts no cost; cut stays queued | source-verified | safe |
| Cull as grade a | grade ladder enforced | source-verified | safe |
| Demand exceeded | capacity gate | source-verified | safe |
| Double sale | settled-lot guard | source-verified | safe |
| Waived cooler/cost | no cut cost line exists, so this guard is untestable | source-verified | FBE-04 |

## End-to-end trace

- **Exposed**: rejection codes
- **Reachable**: most guards reachable
- **Executed**: synchronous
- **Effective**: no state mutation on reject
- **Observable**: codes specific
- **Settled / durable**: no cash mint
- **Repeatable**: retry after cure

## Verdict

Partially functional. Finding: FBE-04, FBE-05 (open).
