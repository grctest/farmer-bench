# Findings and fixes - layer hens and eggs

Severity-ranked. **Critical: 0, High: 0, Medium: 4, Low: 6.** Runtime was not re-probed; all findings are source-verified.

## Resolved since prior audit

| Prior id | Disposition | Current evidence |
|---|---|---|
| F04-01 floor-egg degradation ignores coop temperature | **Still open** | `FLOOR_EGG_COOP_TEMP_C = 20` (`src/farmbench/engine/species-husbandry.ts:70`) is still passed to `floorEggNightPatch` (`:871-876`) instead of a persisted temperature; the warm term is `poultry.ts:746-748`. |
| F04-02 cold-chain failure unobservable when `holdingTempC` is unstamped | **Still open** | `warm = (stored.holdingTempC ?? EGG_SAFE_STORAGE_TEMP_C) > EGG_SAFE_STORAGE_TEMP_C` (`species-husbandry.ts:1030-1032`); no egg-lot writer stamps `holdingTempC` (only crop/flower/root storage paths do). |
| F04-03 stale `allocateSequentialShares` reference | **Still open** | Deprecated alias still at `src/farmbench/engine/livestock-reserves.ts:546-548`. |
| F04-04 `eggChoreGrade` is module-private | **Still open** | `function eggChoreGrade` at `src/farmbench/engine/species-husbandry.ts:90`, not exported. |

None is resolved by this run.

## M-01 - Floor-egg aging ignores actual coop temperature

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/species-husbandry.ts#floorEggNightPatch:852-925` (constant passed at `:871`), `FLOOR_EGG_COOP_TEMP_C` (`:70`), consumer `src/farmbench/engine/poultry.ts#floorEggDegradationFor:731-766`.
- **Caller chain:** Night -> `advanceSpeciesChoresNight:937` -> `floorEggNightPatch` -> `floorEggDegradationFor`.
- **Persisted before/after:** `floorEggAgeDays`, `floorEggContaminationPct`, `productUnits` are written from a fixed 20 C regardless of the persisted `speciesDetail.brooderTempC`.
- **Ledger/NAV effect:** indirect through lost egg units and lot value.
- **Exact fix:** pass the herd's persisted brooder/coop temperature (`herd.speciesDetail?.brooderTempC`) or add a persisted `coopTempC` written by the ventilation path.
- **Positive regression:** brooder 34 C, age floor eggs one night -> broken/contamination percentages strictly greater than at 20 C.
- **Negative regression:** brooder absent or 20 C -> identical patch to today.

## M-02 - Warm egg cold-chain branch is unreachable (no egg-lot `holdingTempC` writer)

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight:1030-1032`; egg lot creation `:416-443`.
- **Caller chain:** Night egg-lot loop reads `storageQuality.holdingTempC`; the only writers are crop/flower/root storage handlers (`src/farmbench/tools/registry/storage.ts`, `crop-quality.ts`, `infrastructure-assets.ts`).
- **Persisted before/after:** an egg lot has `storedYearIndex/storedDay` only; absence of `holdingTempC` is treated as safe, so a warm-stored lot is never haircut or spoiled.
- **Ledger/NAV effect:** overstates egg lot value under warm storage.
- **Exact fix:** stamp `holdingTempC` at egg-lot creation from the coop/storage temperature, or treat unknown as unknown and step the grade down instead of defaulting to safe.
- **Positive regression:** lot stamped at 20 C, advance 7 nights -> grade `B` and `EGG_COLD_CHAIN` notice.
- **Negative regression:** lot stamped at 5 C stays `A` until the 21-day stale step.

## M-03 - Disposal compounding runs unconditionally while the design says it is opt-in

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/finance/lifecycle-night.ts:51`; `src/farmbench/engine/livestock-husbandry.ts:54,1674`.
- **Caller chain:** Night finance composer -> `disposalCompoundingNight` -> `advanceDisposalCompounding`.
- **Persisted before/after:** undisposed death -> `fines` debit, `cash`/`accounts_payable` credit, key settled, possible enteric disease.
- **Ledger/NAV effect:** cash/payable and herd value.
- **Exact fix:** guard on the persisted flag and publish the preview otherwise, or delete the dead flag and correct the doc. One shared owner across the animal audits.
- **Positive regression:** flag unset -> no `fines` entry, preview positive.
- **Negative regression:** flag set -> one keyed charge, no repeat.

## M-04 - Multi-carcass compounding prices every death at the newest death's lateness

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-husbandry.ts#staleDisposalClock:1575-1580`; `#advanceDisposalCompounding:1683-1703`.
- **Caller chain:** finance Night -> stale clock -> charge -> all keys settled.
- **Persisted before/after:** deaths at ordinals 10 and 100 -> charge from 100, both keys marked.
- **Ledger/NAV effect:** older carcass charge understated forever.
- **Exact fix:** price each outstanding death by its own lateness and key; publish per-death preview.
- **Positive regression:** 90-day-apart deaths -> oldest lateness priced, each key once.
- **Negative regression:** single death unchanged.

## L-01 - No age-driven shell-quality decay

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/poultry.ts#layerLayMultiplier:642-655`; `advanceLayerProgramNight:845-860`.
- **Caller chain:** Night layer program and daily production factor.
- **Persisted before/after:** `shellQualityPct` stays at 96 for the flock's life except a forced molt (-6 then +4 recovery).
- **Ledger/NAV effect:** egg grade cannot decay from a long lay cycle; only molt can move it.
- **Exact fix:** decay shell quality with batch age on the published curve and let a molt recover it.
- **Positive regression:** 400-day-old flock has shell below a fresh flock's.
- **Negative regression:** fresh flock stays 96.

## L-02 - `eggChoreGrade` is module-private despite being the settled grade authority

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/species-husbandry.ts#eggChoreGrade:90`.
- **Caller chain:** `performSpeciesChore:400`.
- **Persisted before/after:** none; it cannot be imported or validated externally.
- **Ledger/NAV effect:** none directly.
- **Exact fix:** export it or document it as internal with `performSpeciesChore` as the public entry.
- **Positive regression:** shell <80 -> grade `B`; range housing -> `free-range A`.
- **Negative regression:** confinement shell >=80 -> `A`.

## L-03 - Deprecated allocator alias remains the name used by design text

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-reserves.ts:546-548`.
- **Caller chain:** none; the live call uses `allocateProportionalShares` at `:679`.
- **Persisted before/after:** none.
- **Ledger/NAV effect:** none.
- **Exact fix:** update references; keep the alias for compatibility.
- **Positive regression:** a shortfall shares the same coverage fraction across heads.
- **Negative regression:** an old import still gets the proportional result.

## L-04 - Donation omits the herd withdrawal probe

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/community.ts:1461-1465`.
- **Caller chain:** `donate` -> `lotConsumptionBlock` without `withdrawalActive`.
- **Persisted before/after:** withdrawn egg lot donated; standing rises.
- **Ledger/NAV effect:** no cash mint; standing neutralized in NAV.
- **Exact fix:** pass the aggregate withdrawal or lot probe.
- **Positive regression:** withdrawn lot -> residue hold refusal.
- **Negative regression:** clean lot unchanged.

## L-05 - Shared-water contact factor is unreachable

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-disease.ts#withinHerdContactFactor:48-64`; call `src/farmbench/engine/livestock-tick.ts:1108-1137`.
- **Caller chain:** tick -> `advanceHerdDisease` without `sharedWater`.
- **Persisted before/after:** prevalence grows as if water were shared.
- **Ledger/NAV effect:** none directly.
- **Exact fix:** pass a trough-layout flag or delete the dead parameter.
- **Positive regression:** separate waterers -> 0.75 factor.
- **Negative regression:** shared waterer unchanged.

## L-06 - Per-head hunger/thirst tiers are never published

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/livestock-reserves.ts#herdDetailNutritionStatus:840`, `#nutritionShareAlerts:867`.
- **Caller chain:** none in `src`.
- **Persisted before/after:** no state change; observation omits the tier roll-up.
- **Ledger/NAV effect:** none directly.
- **Exact fix:** surface from herd observation and merge the alerts.
- **Positive regression:** starving flock -> high severity alert with ids.
- **Negative regression:** fed flock -> no alert.
