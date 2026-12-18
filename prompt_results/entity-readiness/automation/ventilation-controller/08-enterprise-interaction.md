# Stage 8: Interaction with the enterprise it serves

**Stage verdict: Partially functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | The controller acts through the Night pass; the herd surface (`manage_livestock` microclimate) is separate and registered. |
| Reachable | PASS | A `frost_heater` rule plus one serviced, powered ventilation controller binds the opening layer herd. |
| Executed | PARTIAL | The effect runs, but the rule's `herdId` scope is not passed to it (F-VC-03), and a range-only herd is silently skipped (F-VC-11). |
| Effective | PASS | `healthPct` +0.5 is consumed by NAV (`livestockNavValueCents`), welfare (`welfareHealthScore`) and the next livestock tick. |
| Observable and recoverable | PARTIAL | Power/asset failures publish notices with next tools; a frost Night with no eligible herd publishes nothing. |
| Settled and durable | PASS | The herd delta persists and is bounded by the livestock invariant. |
| Repeatable and economical | NOT VERIFIED | Economics are in stage 12. |

## Trace

| Link | Exact source |
|---|---|
| Enterprise seam | `HerdState` (`src/farmbench/engine/state/herd-state.ts`): `head`, `healthPct`, `housing` (`confined`/`range`), `ventilationAirflowHours`, reserves, condition |
| Controller effect | `automation-effects.ts#autoVentilation` |
| Housing predicate | `herd.housing !== 'range'` -> confined and undefined housing both count |
| Heat-stress seam (not touched) | `livestock-tick.ts#thermalReserveForHerd` -> `heatFactorForHerd({ ..., airflowHours: herd.ventilationAirflowHours, ... })` (lines 254-281) |
| Manual airflow writer | `registry-livestock-husbandry.ts` microclimate action (lines 1200-1300): bounded 0-24 h, fee 4,000c when it changes |
| Health consumer 1 | `zone-observability.ts#livestockNavValueCents` -> `scoring.ts#environmentalQualityBreakdown` -> NAV |
| Health consumer 2 | `livestock-welfare.ts#welfareHealthScore`/`herdWelfare` |
| Health consumer 3 | `livestock-tick.ts#adjustedHealthPct` (thermal/disease/overstock/grazing/care deductions, range bonus) |
| Herd health drift | `livestock.ts#updateLivestock` (starved -2.5/tick; recovering +0.25/tick; condition drift adds `healthDelta`) |
| Persisted state | `state.livestock[]` |
| Evidence class | source-verified |

## Entity-specific checks

- **Control Night with no asset, no power, no input.** Source: `runNightAutomations` with an empty asset list and no `extendedSystems.power` leaves every automation-owned variable untouched (see stage 4). The controller cannot change herd state when it does not exist. (The wider Night tick still advances unrelated infrastructure notices.)
- **Named downstream read consumes the persisted delta.** `livestockNavValueCents` multiplies the opening herd value by `headRatio * healthRatio * conditionRatio`; a +0.5 health point is a real, signed NAV delta in the herd-condition bucket. `welfareHealthScore` (20% of health) and the next tick's `adjustedHealthPct` read the same persisted value. This mirrors the feeder's inventory/reserve and milker's `lastMilkDay` examples: the delta is consumed, not just stored.
- **Frost vs thermal stress.** The controller fires on a frost Night and heals +0.5. Cold stress separately lowers health through `thermalHealthPenalty` in the livestock tick; the controller offsets a small part of that but does not change `thermalFactor`, mortality or shelter relief.
- **Heat stress is not served (F-VC-10).** The only modelled ventilation variable is `herd.ventilationAirflowHours`, which reduces `heatFactor` on hot days. The capital "Ventilation controller" never writes it; only the paid manual microclimate action does. On a hot day the controller has no effect at all (its branch only handles frost).
- **Rule scope (F-VC-03).** `executeAutomationAsset` calls `applyAutomationEffect(state, asset.kind, clock, asset.linkedId, seed)`. The rule's `herdId`/`fieldId` is used only by `assetForRule` to select the asset. An unlinked controller therefore targets every non-range herd even when the rule was written for one herd. A linked controller is correctly scoped.
- **Scale vs target (F-VC-11).** The 40-head purchase gate sums all livestock head, including range herds, while the effect filters `housing !== 'range'`. A pasture-only herd can satisfy the gate and buy a controller that warms nothing; a frost Night with no eligible herd returns `{ state, notes: [] }` and the execution row only says `applied: false`, with no reason naming the housing filter.
- **Failure is not silent for power.** An unpowered, bound controller logs `power_unavailable` and appends `POWER_UNAVAILABLE`, which the alert layer maps to `get_power_status`; the message names `refuel_generator`/`buy_automation`. A worn-out controller raises `AUTOMATION_ASSET_WORN_OUT` with `service_automation` (though the code map still says `buy_automation`, F-VC-12).

## Findings

- F-VC-03 (Medium): rule `herdId` does not scope the effect.
- F-VC-10 (Medium): controller does not use the modelled airflow/thermal seam.
- F-VC-11 (Low): scale gate counts untargetable range herds; silent no-op when no target.

Back to the [pack index](README.md).
