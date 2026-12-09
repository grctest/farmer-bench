# Findings and fixes - grain dryer controller

No runtime probe was run. Enhancement pass: every finding re-derived from current source (source-verified unless marked otherwise).

| ID | Severity | One line |
|---|---|---|
| GD-F01 | Medium -> Low | The automation fallback assigns a gallons-per-bushel-per-point constant to a litres-per-bushel field (latent: the charged fuel does not read that field) |
| NEW-01 | Medium | Night drying never draws down the persisted dryer fuel tank, so the tank refusal cannot fire after the first fill |
| NEW-02 | High | Night drying skips shrink, value re-pricing, grade and heat-damage settlement that the manual drying authority applies |
| NEW-03 | Medium | Night drying ignores the persisted dryer's `conditionPct`/`outOfService` service gate |
| NEW-04 | Medium | One `overnight_work_continuation` rule binds only the first matching asset, so a second dryer/scraper/collector never runs |
| NEW-05 | Low | Automation fuel posts to `utilities` while manual drying fuel posts to `fuel_expense` |

## GD-F01 (Medium -> Low) - Unit mismatch in the fuel-rate fallback

- Where: `src/farmbench/engine/automation-effects.ts#autoGrainDrying`:
  `fuelLitresPerBu: state.dryer?.fuelLitresPerBu ?? DRYER_FUEL_GALLONS_PER_BU_PER_POINT`
  (`automation-effects.ts:451-452`, source-verified).
  The same fallback elsewhere uses `dryerProvisionalFuelLitresPerBu()` (`src/farmbench/engine/infrastructure-assets.ts:2369-2371`).
- Impact (corrected): the mismatch is real - a gallons-per-bushel-per-moisture-point value is stored in `DryerState.fuelLitresPerBu` (`drying.ts:38-41`) - but the original claim that "the planned fuel and the ledger charge are wrong" overstates it. `planDryerBatch` consumes `fuelLitresPerBu` only to populate `plan.fuelLitres` (`drying.ts:763-767`, `:798-802`), and `autoGrainDrying` never reads `plan.fuelLitres`: it charges `dryerBatchFuelGallons(plan.acceptedBu, removedPct, DRYER_FUEL_GALLONS_PER_BU_PER_POINT)` (`automation-effects.ts:477-481`) and converts to litres with its own `DRYER_LITRES_PER_GALLON` (`automation-effects.ts:366`, `:498-500`). The ledger charge is therefore correct today; the defect is latent wrongness in `plan.fuelLitres` (understated ~3.785x) for any future consumer. The fallback is also nearly unreachable: `DryerState.fuelLitresPerBu` is required (`drying.ts:40`, `state/types.ts:542`) and the function early-returns when `state.dryer` is absent (`automation-effects.ts:433-445`), so only legacy persisted dryers lacking the field hit it. Severity Medium -> Low.
- Note on the cited comparison path: `dryerServiceAdjustedBatch` (`infrastructure-assets.ts:2399`) currently has no caller in `src/` (grep `dryerServiceAdjustedBatch`: definition only), while the live manual `dry_batch` path uses its own `PROVISIONAL_DRYER_FUEL_LITRES_PER_BU = 0.02` fallback (`tools/registry/storage.ts:365`, `:371-383`). "Matching the storage path" is therefore not a single live authority.
- Fix (improved): at `automation-effects.ts:451-452` use `DRYER_FUEL_GALLONS_PER_BU_PER_POINT * DRYER_LITRES_PER_GALLON` (the local constant already at `automation-effects.ts:366`) rather than importing `infrastructure-assets.ts`, which documents a module-cycle TDZ hazard on exactly this read (`infrastructure-assets.ts:2368`). Concurrently collapse the three provisional fuel-rate authorities (`drying.ts:73`, `storage.ts:365`, `infrastructure-assets.ts:2369`) into one exported reader owned by `drying.ts` - otherwise a local fix leaves `plan.fuelLitres` disagreeing between paths.
- Positive regression: with no persisted rate, a 1,000 bu lot at 20% dried to 15% produces `plan.fuelLitres` equal to `dryerBatchFuelGallons(1000, 5, DRYER_FUEL_GALLONS_PER_BU_PER_POINT) * 3.785411784`, and the manual path's `estimateDrying(...).fuelGallons` equals the automation's charged gallons for the same lot and drop.
- Negative regression: with a persisted `fuelLitresPerBu`, the plan and the charge are bit-identical to today (the fallback is not read), and the ledger posting for a dry night is unchanged.

## New findings (enhancement pass)

## NEW-01 - Night drying never draws down the persisted dryer fuel tank (Medium)

- Evidence class: source-verified.
- Where: `src/farmbench/engine/automation-effects.ts#autoGrainDrying` reads `state.dryer.fuelGallonsAvailable` at `:501-513`, but the returned state (`:546-555`) writes only `inventory`, `ledger` and `finance`. Grep for `fuelGallonsAvailable` finds only reads/gates: `automation-effects.ts:502-503`, `tools/registry/storage.ts:984-985`, `:1087-1088`, `infrastructure-assets.ts:2456-2458`, declared at `state/types.ts:546`. No site decrements it.
- Why it matters: the documented `AUTOMATION_NO_DRYER_FUEL` refusal ("tank short") can only fire if one night's burn exceeds the whole remaining tank; after the initial fill the tank is effectively infinite even though the README advertises the refusal as a working failure mode. Cash is charged, so it is not a money mint, but persisted inventory and the gate are fiction. The manual `dry_batch` path has the same read-only gate (`storage.ts:983-997`, `:1040-1045`), so this is a shared root cause; fix it once in the dryer-fuel owner, not per caller.
- Fix: in the returned state write `dryer: { ...state.dryer, fuelGallonsAvailable: state.dryer.fuelGallonsAvailable - fuelGallons }` (guarding the undefined case) in both `autoGrainDrying` and `dry_batch`; optionally also meter the exact litres burned rather than whole gallons.
- Positive regression: starting at 100 gal, N identical nights leave `100 - N * fuelGallons` and the refusal fires on the night the remainder is short.
- Negative regression: a dry lot (no plan) leaves the tank untouched; a refused dry (no cash) leaves the tank untouched.

## NEW-02 - Night drying skips shrink, value re-pricing, grade and heat-damage settlement (High)

- Evidence class: source-verified.
- Where: `src/farmbench/engine/automation-effects.ts#autoGrainDrying` applies drying as `{ ...lot, moisturePct }` only (`:526-532`). The manual authority `dryGrainLot` (`src/farmbench/engine/drying.ts:450-499`) conserves dry matter: `estimateDrying` computes `outputQuantityBu = quantityBu * (100 - moisturePct) / (100 - targetMoisturePct)` (`drying.ts:161-163`), and `dryGrainLot` writes the shrunken quantity, re-prices `valueCents` at the pre-dry unit price, updates `grade` via `grainGradeAfterDrying`, and records `dryingFeePaidCents`. The manual handler additionally applies heat damage and a `heat_damaged` grade (`tools/registry/storage.ts:905-981`).
- Why it matters: the automation removes moisture without losing water weight or value - a wet lot keeps its full bushel count and value while becoming dry. That is a value mint relative to the manual path (which loses ~5-6% of bushels drying 20% -> 15%) and bypasses heat-damage docking entirely because `planDryerBatch` is called without `dryingTempC`/`cropId` options (`automation-effects.ts:467-473`). Repeated nights compound the advantage; economically exploitable, hence High.
- Fix: settle each accepted portion through `dryGrainLot` (or `estimateDrying`) and carry the returned lot's quantity/value/grade/heat fields into `inventory`, exactly as `dry_batch` does; keep the existing fuel charge.
- Positive regression: a 1,000 bu lot at 20% dried to 15% by Night leaves the same quantity, value and grade as `dry_batch` on the same lot (fee aside), and a high-air-temperature dryer can produce the `heat_damaged` grade.
- Negative regression: a lot already at or below the safe ceiling is byte-identical (no shrink, no mint); a lot dried by Night still clears the wet clock.

## NEW-03 - Night drying ignores the persisted dryer's service gate (Medium)

- Evidence class: source-verified.
- Where: `autoGrainDrying` checks only `state.dryer === undefined` (`automation-effects.ts:433`). `DryerAssetState` carries `conditionPct` and `outOfService` (`state/types.ts:539-548`), and the manual path refuses an unserviced dryer via `dryerIsServiced` (`tools/registry/storage.ts:395-401`, `:849-858`, `enablingTool: 'repair_dryer'`).
- Why it matters: a zero-condition or out-of-service dryer still dries at Night, so the dryer's service obligation and its refusal path apply to manual drying only. Hidden state: the agent is told the dryer is broken by one tool but Night keeps running.
- Fix: before planning, refuse when `state.dryer.outOfService === true || (state.dryer.conditionPct ?? 100) <= 0`, returning a specific note with `enablingTool: 'manage_storage'` (or the dryer repair tool) and no state change.
- Positive regression: out-of-service dryer -> no moisture change, no ledger posting, specific note.
- Negative regression: a serviced dryer behaves exactly as today; an absent dryer still returns `AUTOMATION_NO_DRYER`.

## NEW-04 - One `overnight_work_continuation` rule binds only the first matching asset (Medium)

- Evidence class: source-verified.
- Where: `assetForRule` matches on `AUTOMATION_ASSET_PROFILES[asset.kind]?.ruleKind === ruleKind` and returns the first hit (`automation-assets.ts:313-328`). `overnight_work_continuation` is shared by `auto_scraper`, `grain_dryer_controller` and `egg_collector` (`automation-profiles.ts:100`, `:134`, `:146`). The Night pass executes the rule-bound asset (`automation.ts:682-739`) and then marks every other asset `no_enabled_rule` (`automation.ts:745-757`, `boundAssetIdsForRules` at `automation-assets.ts:337-353`).
- Why it matters: with two such assets and one rule (the default rule id is `AUTO-overnight_work_continuation`, `operations.ts:377`), only the first asset in the array ever executes - the grain dryer can stay idle while, say, the scraper runs every night. The advisory text tells the agent to "Buy and service the matching asset" (`automation.ts:695-701`) even when the asset already exists, so the notice is not actionable. The workaround exists (`assetId` binding plus a distinct `ruleId`, `operations.ts:434-482`) but is not disclosed. Shared across the three asset kinds; coordinate the fix with the scraper/collector reports.
- Fix: in the advisory, distinguish "no asset installed" from "matching asset installed but unbound" and name `set_automation` with `assetId` and a distinct `ruleId`; or make `boundAssetIdsForRules`/Night execution bind every serviced matching asset when the rule has no explicit `assetId`.
- Positive regression: two serviced, powered assets sharing the kind and one unbound rule -> both execute once per Night (each worn once), or the second gets an advisory naming `set_automation assetId`.
- Negative regression: a single asset with one rule executes exactly once (no double wear); an explicit `assetId` rule still binds only that asset.

## NEW-05 - Automation fuel posts to `utilities` instead of `fuel_expense` (Low)

- Evidence class: source-verified.
- Where: `automation-effects.ts:533-541` posts `utilities`/`cash`; the manual drying path posts `fuel_expense`/`cash` (`tools/registry/storage.ts:404-419`, `:1026-1033`). Annual automation maintenance also posts `utilities` (`automation-assets.ts:417-427`), which is arguably right for maintenance but not for metered fuel.
- Why it matters: expense classification drift between two paths for the same input (propane), so any fuel-expense readout or margin report misses Night-dried fuel. Localized ledger/schema drift, hence Low.
- Fix: post the metered fuel leg to `fuel_expense` in `autoGrainDrying`; leave maintenance on `utilities`.
- Positive regression: a Night dry and a manual dry of the same lot produce the same `fuel_expense` increase.
- Negative regression: maintenance postings are unchanged; the ledger stays balanced.

## Enhancement pass summary

| ID | Original severity | Disposition | Enhanced severity |
|---|---|---|---|
| GD-F01 | Medium | Corrected (mechanism confirmed; impact overstated, fallback near-unreachable) | Low |
| NEW-01 | - | New | Medium |
| NEW-02 | - | New | High |
| NEW-03 | - | New | Medium |
| NEW-04 | - | New | Medium |
| NEW-05 | - | New | Low |

Counts: confirmed 0 / corrected 1 / invalidated 0 / new 5. No finding was invalidated; no runtime probe was authorised, so no claim here is runtime-probed.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-NIGHT-DRY` - Night drying settles shrink/value/grade/heat like dry_batch. Source: `engine/automation-effects.ts`. Test: `tests/unit/engine/enh-dryer-night.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
