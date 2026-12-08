# Stage 5 - Health and biosecurity: best and worst

**Verdict: Partially functional** (source-verified; not runtime-probed).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Treatment + withdrawal | `src/farmbench/engine/livestock-health.ts#recordTreatment`, `#withdrawalTicksRemaining`; sale gate consumes the persisted treatments (`src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`) | source-verified |
| Disease progression | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` called in the Night pass; pathogen pool, density/ventilation risk, vaccination coverage | source-verified |
| Natural poultry HPAI | `POULTRY_HPAI_ANNUAL_RISK = 0.001`, `POULTRY_HPAI_SPECIES = ['layer','broiler']` drawn in `livestock-disease.ts` when `poultryHpaiDrawEnabled` is true; `src/farmbench/engine/livestock-tick.ts` passes `poultryHpaiDrawEnabled: true` | source-verified |
| Control zone | `CALIBRATED_DISEASE_RESPONSE.poultryHpai = { depopulate: true, controlZoneMiles: 6.2, indemnityApplies: true }` (`src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_DISEASE_RESPONSE`); `insideControlZone` (`src/farmbench/engine/livestock-reportable.ts#insideControlZone`) is consumed by the sale gate | source-verified |
| Depopulation + indemnity | `src/farmbench/engine/livestock-reportable.ts#depopulationPlan` derives `valueRemovedCents` and applies `DEPOPULATION_INDEMNITY_RATE`; refuses without a standstill/order or a reason | source-verified |
| Vet call | `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` (module exists in the current tree), registered through the livestock husbandry tools | source-verified |
| Welfare | `src/farmbench/engine/livestock-welfare.ts#herdWelfare` reflects bedding, condition and health | source-verified |

## Trace

Infection (natural draw or `report_disease`) -> `advanceHerdDisease` -> herd `disease` state -> sale gate + welfare + mortality. Reportable order -> standstill, control zone stamped on `herd.disease` -> depopulation via `depopulationPlan` -> indemnity posted from the removed animal value, not a caller figure.

## Findings

### LH-F07 - Documentation drift around the natural poultry HPAI draw (Low)

`src/farmbench/engine/livestock-reportable.ts#insideControlZone`'s comment says the module "deliberately does NOT introduce a natural poultry HPAI draw", but `livestock-disease.ts` now draws `POULTRY_HPAI_ANNUAL_RISK` for layer/broiler and `livestock-tick.ts` enables it. The prompt's closing caveat ("L-F1 is still open ... no natural poultry draw") is therefore stale; the mechanic is now present.

- Fix: update the `insideControlZone` comment (and any stale prompt text) to point at `livestock-disease.ts#POULTRY_HPAI_ANNUAL_RISK`.
- Positive regression: with `poultryHpaiDrawEnabled: true` and a fixed seed that draws below the daily HPAI risk, a layer herd gets `pathogen: 'high_path_ai'`, `quarantined: true`.
- Negative regression: broiler draw disabled -> no HPAI state appears across 365 days.

### LH-F08b - Natural HPAI does not itself order depopulation (Medium)

The natural draw creates a 14-day quarantined disease state (severity 0.6), but `depopulationPlan` requires an active reportable standstill/order and a recorded reason. Nothing in the draw path calls `orderStandstill`; the agent (or an event) must report it. The prompt's "confirm it triggers depopulation, a control zone and an indemnity" is only satisfied after an explicit order.

- Fix: in `livestock-tick.ts` where the HPAI infection is returned, also invoke the reportable-order helper (or surface a high-severity notice with the enabling tool) so an HPAI-positive flock gets a standstill/control zone deterministically.
- Positive regression: HPAI drawn -> same-phase notice with `enablingTool` and a persisted order; control zone blocks sale.
- Negative regression: no HPAI -> no order, no zone.

Enhancement-pass correction (source-verified): the natural HPAI state (`livestock-disease.ts:323-337`) already blocks sale via `herdQuarantined` (`livestock-sale-gate.ts:465-474`) and already satisfies `depopulationPlan`'s standstill test, because `standstillStatus` derives active/reportable from the persisted disease (`livestock-reportable.ts:285-309`, `:329-351`) once a reason is supplied. What is missing is the explicit order that stamps `controlZoneMiles`/`standstillRadiusMiles` - `orderStandstill` is the only writer (`livestock-reportable.ts:200-269`). The fix should target the control-zone order, not depopulation eligibility.

### LH-F09 - Egg collection ignores active withdrawal (Low)

`collectLivestock` only runs the withdrawal gate for dairy milk (`src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock`, milk-only block). Eggs from a medicated flock are collected into a lot; the sale gate blocks the sale afterwards, so there is no premium leak, but a contaminated lot is created and lingers. The prompt requires the sale block (met) and non-premium shipping (met by the gate).

- Fix: apply `checkLivestockSaleAllowed` to the egg collect path as well, returning `WITHDRAWAL_BLOCKED` with the treatment id, or stamp `withdrawalActive: true` on the egg lot for the sale gate.
- Positive regression: treat a hen with a 21-day withdrawal, collect eggs -> rejected or lot stamped.
- Negative regression: no treatment -> collect unchanged.
