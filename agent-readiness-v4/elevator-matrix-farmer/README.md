# The elevator-matrix farmer — agentic readiness audit (v4)

## Scope

Fresh re-analysis of one narrow strategy: a harvest-delivery optimizer whose edge is the elevator matrix — ranking haul destinations, booking slots, and managing grade/moisture dockage to maximise delivered cash price. Forward contracting, hedging, processing and direct marketing are out of scope except where a delivery decision touches them. In scope: the four-phase/365-day clock, public tool surface, and all seven stages in prompt §3.

## Method

- Read every non-test `lat.md/*.md` doc plus root `README.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), with special attention to `lat.md/marketing-channels`, `lat.md/crop-operations`, `lat.md/events-markets`, `lat.md/community-welfare`, `lat.md/tool-domains`, `lat.md/tool-catalog`, `lat.md/agent-readiness`.
- Consulted v1/v2 (no folder for this scenario), the v3 folder (`agent-readiness-v3/elevator-matrix-farmer/README.md`, `findings-and-fixes.md` + stage docs), `CHANGELOG.md`, and `lat.md/agent-readiness.md` (V2, Post-v2, Final, V3 sweep, V3 findings remediation).
- Re-derived every v3 finding (F-01…F-13) against current source by opening the cited `src/...` files. The published reference baseline was read directly. **v3 fixed-seed probe scripts were NOT re-run in v4 (source-verified, runtime not re-probed)**; probe-derived v3 numbers are historical.

## Fresh bottom line

This scenario changed the most since v3. The **critical run-killing haul crash is FIXED** (`src/farmbench/engine/state/invariants.ts:408` now exempts `ELEVATOR_RECEIVING_STRUCTURE_ID`; `crop-haul.ts:70` uses the shared id), **delivery enforcement is on by default for `standard` runs** (`market-system.ts:81`), and **missed delivery windows now change price** through standing folding + a real miss penalty (`logistics.ts:752-768`). Destination ranking is consumed in `haul_load` and buyer premium/basis reaches settlement (`logistics.ts:428-442,735-751`) — a partial fix of the "cosmetic destination" finding. Published profitability flags are verified bidirectionally (2/3 profitable; seed 1 unprofitable), so F-10 stays partial. `elevatorSettlementCents` is now the live settlement calculator (`logistics.ts:1110`) — F-08 FIXED (partial). Still open: no rank-ahead preview tool (F-07), queue idle cost from leftover overbooking (F-09), and partial reputation/destination wiring (F-03/F-06 residuals). No new regressions found.

## Findings at a glance

Status: `FIXED` = v3 finding closed by applied post-v3 fix (current source verified); `still-open` = confirmed present now; `partial` noted where some wiring landed.

| ID | Severity | Status | Summary |
|---|---|---|---|
| F-01 | Critical | FIXED | Haul lot no longer crashes the run; elevator structure id exempted from storage invariant. |
| F-02 | High | FIXED (residual) | `haul_load` now returns `enablingTool: 'activate_work_order'`; order still needs manual activation. |
| F-03 | High | still-open (partial) | Ranking/buyer premium now reaches settlement, but destination choice is still not a full first-class settlement input. |
| F-04 | High | FIXED | Delivery enforcement now defaults true on `standard` runs. |
| F-05 | High | FIXED | Missed windows now apply a price penalty and fold standing into the buyer score. |
| F-06 | Medium | still-open (partial) | Standing now folded into buyer score; full reputation/terms wiring still incomplete. |
| F-07 | Medium | still-open | No read-only rank/queue/dockage preview tool. |
| F-08 | Medium | FIXED (partial) | `elevatorSettlementCents` now live at `logistics.ts:1110`; `selectElevatorBuyer` still barrel-only and fee constant duplicated. |
| F-09 | Medium | still-open | Queue idle cost still derived from leftover overbooking, not shared/NPC queue. |
| F-10 | High | still-open (partial) | Published flags verified bidirectionally; seed 1 unprofitable, no elevator-matrix band. |
| F-11 | — | FIXED | Grade/moisture/dockage settlement reaches cash with caller marks ignored. |
| F-12 | — | FIXED | Fallback schemas expose delivery args; slot cap enforced with `SLOT_FULL`. |
| F-13 | — | FIXED | Inspection defect reveal seeded, opt-in, only downgrades. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Graded lots, `get_profit_levers`, observation, orientation reads |
| [stage-2-destination-ranking.md](stage-2-destination-ranking.md) | Freight, handling, buyer ranking, price effect |
| [stage-3-slot-booking.md](stage-3-slot-booking.md) | `schedule_delivery`, cap, queue, haul work orders |
| [stage-4-settlement.md](stage-4-settlement.md) | Settlement ticket, grade discount, moisture, inspection |
| [stage-5-reputation.md](stage-5-reputation.md) | Price/terms multipliers, standing, sale/default recording |
| [stage-6-missed-windows.md](stage-6-missed-windows.md) | Delivery-window misses and penalties |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed economics and whether destination choice pays |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, exact fixes, closed v3 items |

## Severity legend

- **Critical** — crashes a run or makes the persona's core action unreachable.
- **High** — blocks or badly misleads a competent delivery-optimizing agent.
- **Medium** — degraded information, dead code or comparability; a workaround may exist.
- **FIXED / still-open** — v3 status re-derived against current source; "partial" noted where some wiring landed.
