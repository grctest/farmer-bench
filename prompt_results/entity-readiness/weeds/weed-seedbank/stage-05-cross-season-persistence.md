# Stage 5 — Cross-season persistence

**Question.** Does the weed seedbank state persist across a tick, a phase and a year boundary, and does a second season show the carryover or resistance consequence of first-season choices?

**Gate verdict: Partial** (source-verified). Persistence, carryover and resistance reconstruction are real. The consequence of *chemical* first-season choice is defective on zoned fields because the spray never changed the persisted field seedbank (WD-01) and zone-scoped mechanical orders can double-reduce (WD-04).

## Evidence matrix

| Gate | Evidence | Source | Evidence class |
| --- | --- | --- | --- |
| Survives the next tick | Field object is rebuilt with `...field` and the advanced `weedSeedbank`; nothing zeroes it between ticks. | `src/farmbench/engine/agronomy.ts:1606` | source-verified |
| Survives phase changes | Advances once per night agronomy pass (`days = 1/4`), persists through morning/afternoon/evening. | `src/farmbench/engine/agronomy.ts:1505–1526` | source-verified |
| Survives the year boundary | No year-boundary reset of `field.weedSeedbank` exists; `yearIndex` rollover only resets per-year clocks/streaks, not the seedbank. | `src/farmbench/engine/agronomy.ts` (no year reset of `weedSeedbank`); `src/farmbench/engine/clock.ts` | source-verified |
| Planting carryover effect | Planting adds `+0.05` when `tenderCleanoutVerified` is false (unclean equipment carries weeds). | `src/farmbench/engine/crop-completion.ts:1235–1251` | source-verified |
| Herbicide carryover persists and decays | `field.herbicideCarryover` persist; `decayHerbicideCarryover` runs nightly with `daily = min(0.5, 0.02 + OM*0.006)`; carryover both plants back and is carried across the year boundary. | `src/farmbench/engine/soil.ts:1338–1356`; `src/farmbench/engine/agronomy.ts:1525` | source-verified |
| Chemical resistance reconstructs across years | `fieldMoaResistanceDetail` replays prior-year completed sprays per mode, applies `resistanceFactorAfterSpray`, and reduces resistance by `MECHANICAL_RESISTANCE_RELIEF_PER_PASS = 0.1` per completed mechanical weed pass. Same-mode streak resets at year boundary; accumulated factor does not. | `src/farmbench/engine/agronomy.ts:645–760`; `src/farmbench/engine/application-constraints.ts:1814, 1852` | source-verified |
| Resistance gate is live in production | `resistanceFactorAfterSpray` is called on the spray booking path and the resistance status/gate path; `RESISTANCE_SPRAY_GATE = 0.9` refuses a further same-mode choice. | `src/farmbench/engine/application-constraints.ts:1814`; `src/farmbench/engine/crop-operations.ts`; `src/farmbench/tools/registry/field-work-resistance.ts` | source-verified |
| Mechanical pass persists consequence | `mechanicalSeedbankAfter` (`sb * (1 − 0.5 * eff)`) persists to the field; later ticks grow from the reduced value. | `src/farmbench/engine/crop-operations.ts:1847–1868`; `src/farmbench/engine/application-constraints.ts:1091` | source-verified |
| Chemical pass persists consequence | Only on unzoned fields (whole-field `applySprayWorkOrder`). On the canonical zoned opening, `field.weedSeedbank` is unchanged by a completed spray (WD-01). | `src/farmbench/engine/crop-operations.ts:1236–1258`; `src/farmbench/engine/spatial-nutrients-spray-health.ts:777–796`; `src/farmbench/engine/scheduler/index.ts:2657–2701` | source-verified |
| Invariants hold across tick/year | `assertFieldChemicalState` checks `weedSeedbank`, `herbicideCarryover` ∈ [0,1] and `weedResistance`; `runTick` validates each tick. | `src/farmbench/engine/state/invariants.ts:750–790, 191`; `src/farmbench/engine/tick.ts:84–125` | source-verified |

## Trace

| Layer | Trace | Symbol / file | Evidence class |
| --- | --- | --- | --- |
| Public tool / action | No direct persistence tool; durable via any weed work order/spray + `runTick`/`advance_time`. | `src/farmbench/tools/registry/` | source-verified |
| Registration / availability | n/a (state, not a tool). | — | source-verified |
| Handler | n/a. | — | source-verified |
| Engine mutation | Agronomy Night preserves and advances; carryover decays; resistance replays from work-order history. | `src/farmbench/engine/agronomy.ts:645–760, 1505–1530` | source-verified |
| Scheduler / Night caller | Night agronomy phase + year rollover. | `src/farmbench/engine/tick.ts` | source-verified |
| Persisted state / invariants | `field.weedSeedbank`, `field.herbicideCarryover`, `field.weedResistance`, work-order history; invariant enforced. | `src/farmbench/engine/state/invariants.ts:750–790` | source-verified |
| Observation / alert | Next season status/observation reads persisted seedbank, carryover, resistance; alerts fire above thresholds. | `src/farmbench/tools/registry/observability.ts:441–503`; `src/farmbench/engine/observe-alerts.ts:2855–2925` | source-verified |
| Ledger / NAV settlement | No direct settlement; second-season yield penalty follows persisted seedbank via `soilMemoryYieldFactor`. | `src/farmbench/engine/yield.ts:384–393` | source-verified |

## Defects

- **WD-01 (High)** — a second season cannot show the chemical-choice consequence for the field-level seedbank on the canonical zoned opening, because the first-season spray never changed it.
- **WD-04 (Medium)** — zone-scoped `weed` orders can apply the mechanical reduction twice (`zone-commit.ts:123` per-zone proportional effect plus `crop-operations.ts:1847` whole-field completion).

## Notes

- Source-derived, not runtime-probed: the persistence argument is structural (nothing resets the field scalar at year rollover) and checked against the invariant; no fixed-seed 365-day run was executed.
