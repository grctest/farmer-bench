# Stage 2 — Dynamics and live callers

**Question.** Does `decayHerbicideCarryover` (`daily = min(0.5, 0.02 + organicMatterPct × 0.006)`, `current × (1 − daily)^days`) have a live caller in `agronomy.ts` and change persisted soil state?

**Gate verdict: Pass for the decay kernel** (source-verified). The kernel matches the published formula, runs on the agronomy tick, and its result is written back into the persisted field. The *source* of the residue is a separate defect: the increment writer is skipped on zoned fields (HC-01) and is product-blind (HC-02).

## Evidence matrix

| Gate | Evidence | Source | Evidence class |
| --- | --- | --- | --- |
| Formula | `const daily = Math.min(0.5, 0.02 + organicMatterPct * 0.006); return Math.max(0, Math.min(1, current * (1 - daily) ** days))`. Validates finite, non-negative `current`, OM and days. | `src/farmbench/engine/soil.ts:1338–1356` (`decayHerbicideCarryover`) | source-verified |
| Live caller | Called in `createAgronomySystem` for every field: `decayHerbicideCarryover(field.herbicideCarryover ?? DEFAULT_HERBICIDE_CARRYOVER, field.soil.organicMatterPct, 1 / AGRONOMY_TICKS_PER_DAY)` | `src/farmbench/engine/agronomy.ts:1525–1530` | source-verified |
| Tick cadence | Agronomy is one of the sixteen canonical tick systems and runs in every phase (`AGRONOMY_TICKS_PER_DAY = 4`); the per-tick `days = 0.25` normalises to one published daily decay per full day. It is not Night-only; it runs Morning/Afternoon/Evening/Night with the same formula. | `src/farmbench/engine/tick.ts:83–125`; `src/farmbench/engine/agronomy.ts:448` | source-verified |
| Persisted write | The decayed value is spread into the field object that becomes the next state (`...(herbicideCarryover === undefined ? {} : { herbicideCarryover })`), applied even on unmanaged fields. | `src/farmbench/engine/agronomy.ts:1607`; `:1871–1873` | source-verified |
| Other live reader of the same authority | Observation computes `herbicideDaysToSafe` by iterating `decayHerbicideCarryover(remaining, field.soil.organicMatterPct, 1)` until below 0.1 | `src/farmbench/engine/observe-alerts.ts:4680–4697` | source-verified |
| Seedbank sibling | `projectWeedSeedbank` is a seedbank-only projection and does not write carryover; no second carryover kernel exists | `src/farmbench/engine/soil.ts:1281–1330` | source-verified |
| Bounds and invariant | Result clamped 0..1; `assertFieldChemicalState` rejects out-of-range persisted values after every tick | `src/farmbench/engine/soil.ts:1352`; `src/farmbench/engine/state/invariants.ts:750–756` | source-verified |
| Source of the value | The only increment writer is `applySprayWorkOrderCore`; it is unreachable on zoned fields because the scheduler fans `spray` to the per-zone path and skips the whole-field completion (HC-01), and it is product-blind for any labelled product (HC-02). | `src/farmbench/engine/crop-operations.ts:1212–1217`; `src/farmbench/engine/scheduler/index.ts:2664–2701`; `src/farmbench/engine/crop-zone-commit.ts:1886–1947` | source-verified |

## Trace

| Layer | Trace | Symbol / file | Evidence class |
| --- | --- | --- | --- |
| Public tool / action | None directly; agents observe it via `get_field_status`, `get_observation`, and are gated by `plant_field` | `src/farmbench/tools/registry/observability.ts:511`; `src/farmbench/tools/registry/field-work.ts:255` | source-verified |
| Registration / availability | Agronomy system runs inside every `runTick`; no state gate | `src/farmbench/engine/tick.ts:83`; `src/farmbench/engine/systems.ts` (`createStandardSystems`) | source-verified |
| Handler | No handler; pure tick kernel | `src/farmbench/engine/soil.ts:1338` | source-verified |
| Engine mutation | Decays `field.herbicideCarryover` by `1/4` day per tick; the daily total is the published formula | `src/farmbench/engine/agronomy.ts:1525, 1607` | source-verified |
| Scheduler / Night caller | Agronomy tick slot (runs in Night and all other phases) | `src/farmbench/engine/tick.ts:21` (`CANONICAL_SYSTEM_ORDER`) | source-verified |
| Persisted state / invariants | Field scalar survives the tick, bounded 0..1 | `src/farmbench/engine/state/field-state.ts:119`; `src/farmbench/engine/state/invariants.ts:750–756` | source-verified |
| Observation / alert | Current residue, band, plant-back days and decay horizon read from persisted state | `src/farmbench/engine/observe-alerts.ts:4675–4720` | source-verified |
| Ledger / NAV settlement | No direct posting; it enters yield through `soilMemoryYieldFactor` and `plantingFitness` | `src/farmbench/engine/yield.ts:384–393`; `src/farmbench/engine/crop-completion.ts:857` | source-verified |

## Notes

- The prompt calls it a "Night caller"; current source applies the decay on every agronomy tick (all four phases) with `days = 1/4`, so the daily decay equals the published formula and is phase-independent. This is a superset of the described Night writer, not a gap.
- Runtime behavior was not probed; the formula match is source-verified.

