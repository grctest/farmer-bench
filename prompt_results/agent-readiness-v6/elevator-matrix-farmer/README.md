# The elevator-matrix farmer — agentic readiness audit (v6)

Audit of `prompts/scenario-prompts/30-elevator-matrix-farmer.md` against the current tree, 2026-12-29. **Implementation pass 2026-12-31: all findings EM-01..EM-12 fixed and verified.**

> **Run context for every artifact in this folder:** seed = **not run** (source-only audit; no fixed-seed public-dispatcher probe was authorised); `rulesetId = realism_v1`; opening scenario `farm-year-1y` (`configId: standard`); horizon = **365 days / 4 phases per day** (1,460 ticks). Original audit evidence class is **source-verified**; the implementation pass adds **unit-test-verified** evidence for the fixes. No 365-day runtime probe was run.

## Overall verdict (post-remediation)

**Fully functional** (technical support), **not verifiable** (persona economics).

- **Technical support:** every stage now passes its gates. All 12 findings (2 High, 5 Medium, 5 Low) were fixed at the root cause and covered by targeted regression tests: `sell_spot` shares the run-level delivery gate (`EM-01`), `DELIVERY_SCHEDULED` classifies as accepted (`EM-02`), the shared NPC queue is scoped per receiving key (`EM-03`), booking capacity and queue throughput share one per-receiver authority (`EM-04`), settlement keeps the booked destination's premium/basis after capacity fills (`EM-05`), the helper booking path names `activate_work_order` and books the next receiving day (`EM-06`), `get_market_standing` publishes the blended standing rows (`EM-07`), the matrix schema declares `crop_id` and `moisturePct` (`EM-08`), the dead `sell_spot` miss branch is removed (`EM-09`), delivery deadlines carry `enablingTool: haul_load` (`EM-10`), the always-zero miss-penalty field is removed (`EM-11`), and the dead `ScaleTicket` type is dropped with the advisory helpers documented (`EM-12`).
- **Economic result:** **not re-probed.** No seed was executed, so no claim is made that the elevator matrix is profitable. Source arithmetic shows the intended incentives are real (freight, drying, shrink, grade/dockage, queue idle, missed-window loss) and the loop is now gate-consistent; source cannot establish a 365-day persona P&L and no reference farm generalises to this persona.

## Findings summary (post-remediation)

| Severity | Count | Ids | Status |
|---|---|---|---|
| Critical | 0 | — | — |
| High | 2 | EM-01, EM-02 | Implemented and verified |
| Medium | 5 | EM-03, EM-04, EM-05, EM-06, EM-07 | Implemented and verified |
| Low | 5 | EM-08, EM-09, EM-10, EM-11, EM-12 | Implemented and verified |

## Stage verdicts (post-remediation)

| # | Stage | Verdict | Notes |
|---|---|---|---|
| 1 | [Orientation](01-orientation.md) | Fully functional | 5 reads exposed, phase `*`, no prerequisite; delivery deadlines now name `haul_load` (EM-10). |
| 2 | [Destination ranking](02-destination-ranking.md) | Fully functional | Real ranked matrix; NPC queue scoped per receiver (EM-03), capacity/throughput share one authority (EM-04), settlement keeps booked terms (EM-05), schema admits `crop_id`/`moisturePct` (EM-08). |
| 3 | [Slot booking](03-slot-booking.md) | Fully functional | Booking/haul work; `DELIVERY_SCHEDULED` is `ok` (EM-02) and the helper path returns the activation args and books the next receiving day (EM-06). |
| 4 | [Settlement](04-settlement.md) | Fully functional | Ticket math/reconciliation/idempotency solid; delivery-gate parity with `sell_spot` restored (EM-01); booked destination terms survive (EM-05). |
| 5 | [Reputation](05-reputation.md) | Fully functional | Reputation-priced settlement live; `get_market_standing` returns the blended rows (EM-07); stale zero penalty field removed (EM-11). |
| 6 | [Missed windows](06-missed-windows.md) | Fully functional | Night miss posts once-keyed cash loss, standing hit and removable booking; dead `sell_spot` branch removed (EM-09). |
| 7 | [Profit](07-profit.md) | Not verifiable (economics) | Technical support traced and gate-consistent; no seed run, so persona profitability unproven. |

## Pre-remediation audit snapshot (2026-12-29)

The following tables preserve the original source-only audit findings before remediation.

### Original overall verdict

**Partially functional** (technical support), **not verifiable** (persona economics).

- **Technical support:** the full source chain existed — `get_elevator_matrix` → ranking → `schedule_delivery` → `haul_load` → `settle_elevator` → buyer standing → Night `applyDeliveryWindowMisses` → ledger/NAV/invariants. Two High defects and five Medium defects kept the loop from passing every gate: in the default `standard` ruleset `sell_spot` bypassed delivery gating, and the `sell_spot scheduleHaul:true` helper returned `DELIVERY_SCHEDULED`, which the shared classifier reported as `rejected`.
- **Economic result:** **not re-probed.** No seed was executed.

### Original stage verdicts

| # | Stage | Verdict | Notes |
|---|---|---|---|
| 1 | [Orientation](01-orientation.md) | Fully functional | 5 reads exposed, phase `*`, no prerequisite; delivery deadlines lack enabling tool (EM-10). |
| 2 | [Destination ranking](02-destination-ranking.md) | Partially functional | Real ranked matrix; NPC queue leaks across destinations, capacity/throughput mismatch, premium can drop at settlement. |
| 3 | [Slot booking](03-slot-booking.md) | Partially functional | Booking/haul work; helper path returns `rejected` status and hides activation. |
| 4 | [Settlement](04-settlement.md) | Partially functional | Ticket math/reconciliation/idempotency solid; gate parity defect in `sell_spot`. |
| 5 | [Reputation](05-reputation.md) | Partially functional | Reputation-priced settlement is live; effective standing is split across two tools. |
| 6 | [Missed windows](06-missed-windows.md) | Fully functional | Night miss posts once-keyed cash loss, standing hit and removable booking; day-365 edge noted. |
| 7 | [Profit](07-profit.md) | Not verifiable (economics) | Technical support traced; no seed run, so persona profitability unproven. |

## Report contents

- [README.md](README.md) — this index
- [01-orientation.md](01-orientation.md)
- [02-destination-ranking.md](02-destination-ranking.md)
- [03-slot-booking.md](03-slot-booking.md)
- [04-settlement.md](04-settlement.md)
- [05-reputation.md](05-reputation.md)
- [06-missed-windows.md](06-missed-windows.md)
- [07-profit.md](07-profit.md)
- [findings-and-fixes.md](findings-and-fixes.md) — every finding with exact fix and regression scenarios
- [verification.md](verification.md) — method, anchors, schemas, what was and was not verified

## Method

- Source-first re-derivation from `TOOL_REGISTRY` through `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys` and `invokeTool`, then handler → engine → scheduler/Night → observation → ledger/NAV/invariants.
- Read the required `lat.md/` design docs, root `README.md` and `CHANGELOG.md`; consulted no `plans/`, `deferred/`, or earlier audit folder for current status.
- No source, test, catalog, config or `lat.md/` file was modified *during the original audit*. No `bun test`, full check chain, or live model provider was run then.
- The earlier stub files in this folder were overwritten. `prior/` and `probes/` (if present) were not touched.

## Implementation pass (2026-12-31)

- Fixed every finding EM-01..EM-12 in place (engine/logistics/markets/observation + `lat.md` for the dropped `ScaleTicket` anchor).
- Added/updated targeted regression tests; ran only those files plus `bunx biome check` on the touched files and `lat check` (no unrelated sweep).
- Exact commands and results are in [verification.md](verification.md#implementation-verification-2026-12-31); per-finding status is in [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31).
