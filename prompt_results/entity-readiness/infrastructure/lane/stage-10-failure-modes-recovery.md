# Stage 10 — Failure modes and recovery

Enumerate guards and confirm non-destructive rejection with an actionable path. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed** (no dispatcher probe authorized).

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Overdue inspection | Night failure + due notice | source-verified | recover via inspect |
| Failed asset | specific block code with enabling tool | source-verified | recover via repair |
| Blocked field | `infrastructureFieldGate` names ids | source-verified | clear on repair |
| Storm at cap | 40% storm / 15% flood cap present but unreachable for assets | source-verified | {pre}-01 |
| Lien-blocked sale | `lienSaleGuard` / `SALE_REQUIRES_LIEN_RELEASE` at sale outlets | source-verified | independent |
| No mint | rejected repair posts no cash or condition | source-verified | safe |

## End-to-end trace

- **Exposed**: rejection codes from tools and scheduler
- **Reachable**: guards reachable except asset storm path
- **Executed**: rejections are synchronous and non-destructive
- **Effective**: no state change on rejection
- **Observable**: codes name enabling tool
- **Settled / durable**: ledger unchanged on rejection
- **Repeatable**: retry after repair succeeds

## Verdict

Partially functional. Finding: LANE-01, LANE-02, LANE-04 (open).
