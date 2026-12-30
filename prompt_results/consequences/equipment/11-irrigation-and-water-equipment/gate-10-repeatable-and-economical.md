# Gate 10 — Repeatable and economical

**Gate status: Partially functional (technical) / Not verifiable (economical and runtime).**

## Repeatability and term

| Check | Source-derived result | Evidence |
|---|---|---|
| Determinism / streams | Irrigation advice uses `sensors` stream; drought/weather use event/weather streams; water cost is integer cents; water uses `SimClock` and explicit day/year domains | `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice`, `src/farmbench/engine/water-rights.ts#droughtSeverityForState`, `src/farmbench/core/rng.ts` — **source-verified** |
| First-season termination | All action handlers return replacement state; no handheld oracle or external provider is needed for the water path; `sell_machine`/`sell_structure`/`repair_*` produce ordinary state transitions | Source-verified |
| Second-season (730-day) carryover | Water rights reset usage once/year; expiry is year-indexed and dropped from NAV; winterisation is current-year; burst is absolute-day; structure/infrastructure condition persists. **However** stock-water checks lack a year stamp (F-11), and water-system sale is irreversible (F-14) | Source-verified |
| Harness-fault risk | No source-level unchecked throw found in normal water paths; tool handlers return typed result codes for bad input. **Except** the zoned irrigation path can write zone water/saturation without field-capacity assertion, so a malformed/unbounded `zoneSoils` state is not checked by `assertSoils`, and no runtime harness test was run | `src/farmbench/engine/state/invariants.ts#assertSoils` — source-verified |
| Economic viability | The model has asymmetric paid recovery: winterisation 6,000c vs burst 65,000c + 21 days, pivot service 6,000c, water-right acquisition is capitalised in `land`/cash and residual NAV, repair structure is basis-proportional, and infrastructure repair is 15% of registration | Source-verified; **not economically reconciled by a run** |
| Support cost separation | Water-right costs, winterisation, pivot service, sensor recalibration, frost arm and heater costs are separate `utilities`/`repairs`/`professional_fees` lines; they are not folded into crop gross margin | Source-verified |
| Repeatability defect | On the zoned standard path, repeated irrigation orders pass because no `irrigationEvents` are written; the water-right usage and daily well gate never update after the first order. This can make a second season economically non-comparable and can create unbounded zone soil water | F-01; source-verified |
| Year-end sale/re-entry | A `water_system` can be sold when no live herd exists, but `build_structure` does not offer a water-system build; a later livestock purchase cannot restore it (F-14) | `src/farmbench/tools/registry/structures.ts#build_structure` — source-verified |

## Economic result

No runtime or economic run was executed. Therefore:

- The static design prices recovery and preserves support-cost separation.
- The zoned bypass means actual farm cash/NAV and the cost of irrigation are not validated by this audit.
- A proper repeat-seed probe would need to run seeds `1`, `2`, `3` over 365 days, then a 730-day carryover at seed `1`, with `realism_v1` for zone/grid drift, and assert: water right `usedMl` cap, utilities cash post, no negative/unbounded zone water, burst debt, right expiry, pump/well failure and stock-water year boundary.

## Gate conclusion

Source-level repeatability is present at the state and stream level, but Gate 10 cannot pass as-is: the normal zoned water path breaks the economic water accounting and can leave unbounded zone state; the stock-water year stamp and irreversible water-system sale also create second-season defects. Support-cost separation is real, but economic viability is not re-probed.

