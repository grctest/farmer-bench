# Stage 6: Coverage cap

Push a pass past `WORK_ORDER_MASK_CELL_CAP`: does coverage return null with a logged fallback rather than silently claiming full cover?

Verdict: **Partially functional.**

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `WORK_ORDER_MASK_CELL_CAP` (`work-orders.ts:875`). |
| Reachable | Yes | `coverageGridForOrder` (`:923-959`), `advanceWorkOrder` (`:1219-1272`). |
| Executed | Yes | Every zoned advance. |
| Effective | Partial | Returns `null` over the cap and falls back to permille bands; progress stays acres-exact. |
| Observable/recoverable | Partial | `WORK_ORDER_MASK_FALLBACK` emitted to the effect stream (`scheduler/index.ts:1043-1049`). |
| Settled/durable | Yes | `doneRuns` persisted (`work-orders.ts:1275-1291`). |
| Repeatable/economical | Yes | Deterministic. |

## Per-stage trace

- Tool/schema: zoned work order.
- Registration/availability: `coverageGridForOrder`.
- Handler: synthesizes a square grid from `order.acres` at `order.coverage.cellM` (default 10) and returns null when `grid.cells > 100,000` (`:930-958`).
- Engine mutation: `doneRuns` permille bands (`:1271`).
- Scheduler/Night caller: `scheduler/index.ts:1038-1052`.
- Persisted state/invariants: `assertCoverageInvariants` (`:1292`).
- Observation/alert: effect `WORK_ORDER_MASK_FALLBACK`.
- Ledger/NAV: none.
- Source symbol: `engine/scheduler/work-orders.ts#coverageGridForOrder`.
- Evidence class: source-verified; no probe.

## Arithmetic for 1 m

`cellM` is 1 only if the caller passes it; `planForZoneRequest` defaults to 10 (`registry-work-order-zones.ts:257-260`). For 40 acres at 1 m: area = 161,874 m², square side ≈ 402.3 m, so `cells ≈ 162,409 > 100,000` → **null**. The 1 m mask is usable only up to ≈24.7 acres. The opening field is 40 acres, so a 1 m coverage request always falls back.

## Leak check

The fallback does not claim full cover: `doneAcres` and `zoneProgress` remain authoritative and `doneRuns` are permille bands derived from progress (`:1202`, `:1271`). So "silently claiming full cover" does not happen. The cap is a honest fallback, but it makes the 1 m mask unreachable.
