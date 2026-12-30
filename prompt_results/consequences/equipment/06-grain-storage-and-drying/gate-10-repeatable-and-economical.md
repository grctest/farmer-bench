# Gate 10 — Repeatable and economical

## Verdict

**Pass (source-level) / economic viability not re-probed.** The storage and drying engine is deterministic, has no hidden wall-clock or provider dependency, and supports a second crop year (730 days) without a state reset. Support cost (audit/harness cost under ~$0.30) is separate from economic viability; the economic result is not measured because no probe was run.

## Repeatability checks

| Requirement | Evidence | Status |
|---|---|---|
| Second season reaches a terminal state without harness faults | `clock.ts#advancePhase` rolls `yearIndex + 1, day 1`; no code path deletes wet clocks, lots, structures, ledger or payables on rollover; `assertStateInvariants` runs each tick. | Source-verified |
| Deterministic storage/drying draws | `uniform(seed, stream, day, coordinate, ...)` used for failure rolls (`infrastructure-night:<year>:<asset>`), explosion (`storage-explosion:<structure>`), bale spread (`bale-spread:<structure>`); no `Math.random`. | Source-verified |
| Canonical state stability | Optional storage fields are omitted when absent; canonical JSON and snapshot hash order are deterministic (`canonicalStringify`). | Source-verified |
| Guards fail safely | `store_grain` rejects failed/over-cap/mixed bins with coded refusal and unchanged state; `dryBatch` checks `DRYER_BROKEN`, `ALREADY_DRY`, `NO_DRYER_FUEL`, `INSUFFICIENT_FUNDS`, `UNSAFE_STORAGE` before committing; `enter_bin` denies unsafe entry without incident cost; `repair_infrastructure_asset` no-ops at full condition. | Source-verified |
| No free full-value restoration | Recovery lowers quantity or charges cash/fuel; repairs only recover condition, not lost lots; `sell_structure` capped at recorded cost basis and requires an empty structure. | Source-verified |
| Support cost separated from economic result | This report is a static audit; no model/provider calls were made, and the task's harness support cost is independent of the farm's simulated profitability. | Process fact |

## Economic viability (not measured)

- Source-level arithmetic implies the storage prescriptions are usually cheaper than the avoided loss: prep 2,500¢ vs a 0.4× spoilage multiplier; bait 4,000¢ vs a 40-point spread; clean 7,500¢ vs refusal; repair 71,250¢ vs continued 1.25× spoilage and failed-store refusal; drying fee (corn 6¢/bu) + fuel vs a severe-moisture `ELEVATOR_REJECTED`.
- These are qualitative source comparisons only. No fixed-seed dispatcher probe, terminal NAV, net profit, or liquidation basis was computed in this pass. Seed 1 (and repeat seeds 2/3) remain unexecuted.
- The 730-day carryover claim follows from the clock and persistence code, not from an executed two-season run.

## Gate record

| Field | Evidence |
|---|---|
| Public tool/action and schema | Any public storage/drying sequence repeated over 365/730 days; `runTick` |
| Registration / availability predicate | `availableToolsForState`; `runTick` system order; seed passed into Night systems |
| Handler | Public handlers plus deterministic Night systems |
| Engine mutation | `advancePhase` year rollover; deterministic RNG streams; no wall-clock input |
| Scheduler / Night caller | `markets`, `scheduler`, `events`, `observation` fixed order |
| Persisted state | Full `FarmState`; snapshot canonical hash; ledger and NAV |
| Observation / alert | Read surfaces persistent across seasons; notices bounded |
| Recovery action | Same recovery actions and costs in season 2; no free reset |
| Buyer / disposal gate | Same gate in season 2; year-boundary does not regrade |
| Ledger / NAV settlement | `computeNav`/`forcedLiquidationNav`; `assertStateInvariants` each tick |
| Exact source symbol and evidence class | `clock.ts#advancePhase`; `tick.ts#runTick`; `scoring.ts#computeNav`; `source-verified` (runtime economic result not verified) |

## Gate decision

- Repeatable and economical: **Pass** on repeatability and guard safety; **economic viability not verified** (no probe authorized).
