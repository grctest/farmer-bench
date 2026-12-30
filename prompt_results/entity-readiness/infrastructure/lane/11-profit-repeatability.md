# 11 — Profit, invariants and repeatability

## Scope

Reconcile one fixed-seed 365-day year for `lane` (registration, inspection, repair cost vs. the loss it prevents), repeat a second year to prove persistence, and report technical support and economic viability separately.

## Evidence matrix

| Check | Result | Status | Evidence |
|---|---|---|---|
| Fixed-seed 365-day lane run | **not executed** — no operator authorization for a dispatcher probe | n/a | n/a |
| Registration cost | 100,000c (cash→`structures`); `repairCostCents = 15,000c` | source-derived | source-verified |
| Inspection cost | 0c (free; only a risk roll) | source-derived | source-verified |
| Failure cost | 15,000c repair + 15,000c NAV write-down (see stage 09) + lost field access while failed | source-derived | source-verified |
| Positive service value | none in source (no beneficial read of a healthy lane) | **gap** — LANE-16 | source-verified |
| Service penalty avoided by repair | avoids a 25% tile-drainage derate (0.75 floor) on tiled fields and the field work block | source-derived | source-verified |
| Second-year persistence | `dueDay`, `conditionPct`, `failed`, `lastInspected*`, `registeredYearIndex` all persist in `extendedSystems.infrastructure.assets`; `assertInfrastructureState` validates after every tick | source-derived | source-verified |
| Year-boundary behaviour | `assertStateInvariants` holds; but overdue arithmetic adds 365 after any prior-year inspection (LANE-01) | **fail** | source-verified |
| Repeatability of risk draws | inspection draw not year-scoped (LANE-12); Night draw is (`infrastructure-night:${yearIndex}:${assetId}`) | partial | source-verified |
| Invariants | `assertInfrastructureState` in `assertStateInvariants` (invariants.ts line 226) checks bounds, ids, kind, field, dates, failed stamp | **pass** | source-verified |
| Snapshot/run persistence | asset array is plain JSON state; canonical hash includes it | **pass** | source-verified |

## Economics (source-derived; not runtime-probed)

- **Cost of owning a lane:** 100,000c registration (immediate, no return in the model) + up to 15,000c per failure episode.
- **Benefit of owning a lane:** none in source. A healthy lane is not read positively by any settlement; the only lane-driven effects are the 0.75 tile-drainage floor when it fails and the field-work block.
- **Net:** a lane is a pure liability (LANE-16). The "loss it prevents" that the prompt asks to reconcile is not implemented. An agent is rational to never register a lane; a lane becomes valuable only via a design fix that gives it a positive trafficability/service read.
- **Break-even:** not computable until a positive service exists; the 100,000c cost is ~6.7× the repair cost, so the agent needs > 100,000c of prevented loss to break even.

## Technical support vs. economic viability

| Dimension | Result |
|---|---|
| Technical support (source) | **Partial** — registration, inspection, Night failure, block, repair, NAV, storm/flood wiring exist; condition decay missing, overdue clock broken, construct loop dead/deadlocked, general service factor unread. |
| Economic viability | **Not established / negative by source** — healthy lane has no positive service; no fixed-seed evidence. |

## Findings

- **LANE-01/02/03/04/05** block a real repeatable annual loop.
- **LANE-16** is the economic verdict.

## Verdict

- **Partially functional** (technical) and **not viable** (economic) on current source; **runtime-probed: none**.
- Evidence class: `source-verified` / `source-derived` arithmetic; no committed-runtime artifact exists for this entity.
