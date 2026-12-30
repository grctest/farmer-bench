# The elevator-matrix farmer — agentic readiness audit (v6)

Audit of `prompts/scenario-prompts/30-elevator-matrix-farmer.md` against the current tree, 2026-12-29.

> **Run context for every artifact in this folder:** seed = **not run** (source-only audit; no fixed-seed public-dispatcher probe was authorised); `rulesetId = realism_v1`; opening scenario `farm-year-1y` (`configId: standard`); horizon = **365 days / 4 phases per day** (1,460 ticks). Evidence class for every claim in this folder is **source-verified** unless explicitly labelled otherwise. No runtime behaviour is claimed.

## Overall verdict

**Partially functional** (technical support), **not verifiable** (persona economics).

- **Technical support:** the full source chain exists — `get_elevator_matrix` → `get_elevator_matrix` ranking → `schedule_delivery` → `haul_load` → `settle_elevator` → buyer standing → Night `applyDeliveryWindowMisses` → ledger/NAV/invariants. Two High defects and five Medium defects keep the loop from passing every gate: in the default `standard` ruleset `sell_spot` bypasses delivery gating (and writes reputation against a storage-structure id), and the `sell_spot scheduleHaul:true` helper path returns code `DELIVERY_SCHEDULED`, which the shared result classifier reports as `rejected`.
- **Economic result:** **not re-probed.** No seed was executed, so no claim is made that the elevator matrix is profitable. Source arithmetic shows the intended incentives are real (freight, drying, shrink, grade/dockage, queue idle, missed-window loss) but source cannot establish a 365-day persona P&L and no reference farm generalises to this persona.

## Findings summary

| Severity | Count | Ids |
|---|---|---|
| Critical | 0 | — |
| High | 2 | EM-01, EM-02 |
| Medium | 5 | EM-03, EM-04, EM-05, EM-06, EM-07 |
| Low | 5 | EM-08, EM-09, EM-10, EM-11, EM-12 |

## Stage verdicts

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
- No source, test, catalog, config or `lat.md/` file was modified. No `bun test`, full check chain, or live model provider was run.
- The earlier stub files in this folder were overwritten. `prior/` and `probes/` (if present) were not touched.
