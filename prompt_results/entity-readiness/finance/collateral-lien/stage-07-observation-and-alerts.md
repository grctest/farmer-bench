# Stage 07 — Observation and alerts

Verify status disclosure and caller-influence in the readout. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Collateral disclosure | recent commit adds id lists and enforcement flags | source-verified | improved |
| rateBps | finance.ts:1186-1190 computed from `rating` overwritten by caller at :1087-1094 | source-verified | LIEN-02 |
| Mitigation | `persistedLineLimitCents`/`persistedSpreadPts` at :1156-1163 | source-verified | partial |

## End-to-end trace

- **Exposed**: `get_lender_status`
- **Reachable**: phase '*'
- **Executed**: reads state plus whatIf inputs
- **Effective**: top-level `rateBps` can reflect a caller rating
- **Observable**: `whatIf:true` is the only marker
- **Settled / durable**: n/a
- **Repeatable**: stable

## Verdict

Partially functional. Finding: LIEN-02 (Low, open).
