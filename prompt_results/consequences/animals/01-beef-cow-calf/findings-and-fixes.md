# Findings and fixes — beef cow and calf

Severity model: Critical = state corruption/harness crash/money mint/core-loop blocker; High = major missing consequence, exploitable bypass or material valuation failure; Medium = partial mechanic or hidden state; Low = localized schema/document/helper drift.

## BEEF-01 — High

**Finding.** `src/farmbench/tools/registry/markets.ts#marketsToolEntries` (the `send_to_processing` branch at line 1376-1379) pays every non-feedlot species a flat `Math.max(priceFor('cull-cow'), 0)` per head. The same `beef_cow_calf` herd sold live through `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock` is priced by `cullQuoteForHerd` → `cullPriceCurve` and `procedureSaleMultiplier`, so a thin, open or complication-marked cow is discounted there but not through processing. Only `feedlot` receives `beefCarcassGradeForHerd` + `gradeMultiplier` at that outlet. This is a caller-controlled outlet switch that dodges material valuation damage, source-verified.

**Fix.** In the `send_to_processing` non-feedlot branch, replace the flat cull-cow price with `Math.round(priceFor('cull-cow') * procedureAdjustedSaleCents(gradeMultiplier(calfCullGrade({ avgWeightKg, conditionScore, welfareScore })), ...))` or call `cullQuoteForHerd(state, herd, context).priceCentsPerHead` so both live and processing outlets consume the same `cullClassForHerd`/`cullPriceCurve` truth; stamp the resulting grade into `processingQuality` for all meat species, not just `feedlot`.

**Positive regression.** Buy a thin beef cow (condition 2), quote via `get_cull_quote`, then `send_to_processing`: assert payout equals the state-derived discounted quote and that `grade` is carried on the lot.

**Negative regression.** Attempt `send_to_processing species=beef_cow_calf grade=prime` on the same thin cow: assert caller grade is in `ignoredArgs` and payout is unchanged from the discounted value; assert NAV does not increase relative to the live-sale path.

## BEEF-02 — Medium

**Finding.** Under the default `herd` detail level there is no individual dam-to-calf contagion edge. `src/farmbench/engine/livestock-cohorts.ts#advanceAnimalsSeir` is invoked only from `src/farmbench/engine/livestock-detail-tick.ts#advanceHerdDetail`, which runs for `cohort`/`individual` detail via `src/farmbench/engine/run-config.ts#resolveLivestockDetail`. A sick cow in a `herd`-detail run affects pen-mates only through the aggregate `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` hazard multiplier; her own calf is not a separate exposed entity. Source-verified partial mechanic, not a harness fault.

**Fix.** Add a persisted cow-to-calf exposure term in `advanceHerdForTick` using `newbornHead`/`colostrum` and the dam's `disease` when `individuals` are absent, feeding `mastitisMortality`/`diseaseMortality` in `settleMortality`; keep the detail-level SEIR path unchanged so cohort runs stay bit-identical.

**Positive regression.** Under `herd` detail, introduce one diseased cow with a newborn and assert calf mortality hazard rises and a quarantine/blocked-sale alert appears.

**Negative regression.** With no sick dam and an current colostrum cover, assert no calf disease term and no mortality uplift; assert the baseline `standard` state hash is unchanged for a clean herd.

## BEEF-03 — High

**Finding.** No animal-specific fire or spill consequence exists. `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` has no fire event consumer; `src/farmbench/engine/crop-zone-commit.ts#applyPenManureZoneSpread` moves pen manure into zoned soil only under realism zoned commits, and `src/farmbench/engine/grazing.ts#manureHandlingEconomics` is pure and unposted. A barn/hay fire or a milk/feed/water spill cannot damage cow, calf, feed, structure or liability state, and no priced cleanup exists for animals. The prompt explicitly requires recording this gap rather than inferring it from manure accrual.

**Fix.** Add a persisted `herd fireDamage` / `spillContamination` seam consumed in `advanceHerdForTick` with a priced `manage_livestock action=cleanup_spill`/`repair_damage` handler that posts through `postLedgerEntry` and writes residual `healthPct`/`conditionScore`; wire `manureHandlingEconomics` into a paid `manage_livestock action=remove_manure` handler so `standard` runs price removal instead of only accruing `manureKg`.

**Positive regression.** Trigger a bounded fire/spill event and pay cleanup: assert health/condition loss, posted cost, and no full-value restoration.

**Negative regression.** Attempt to relabel a burned/contaminated herd as clean and sell at prime: assert gate or valuation still reflects persisted damage, and assert a clean herd with no event has no charge.

## BEEF-04 — Medium

**Finding.** `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` returns state unchanged unless `rulesetId === 'realism_v1'` or `enableDisposalCompounding === true`. The default run identity for this audit is `standard`, so `disposalCompoundCharge`, `DISPOSAL_COMPOUND_PATHOGEN` and the 30,000-cent cap have no live nightly caller; only the flat feed-lot `dispose` path and `chooseDisposalMethod` charge anything. Source-verified hidden-state limitation.

**Fix.** Either enable the compounding clock for `standard` behind a bounded cap with a single-writer guard on `death` movement ids, or publish the disabled state explicitly in `get_herd_status` so the agent is not told that an uncollected carcass is harmless under the default ruleset.

**Positive regression.** With compounding enabled, leave a dead cow for `DISPOSAL_COMPOUND_DEADLINE_DAYS + 2` nights: assert a bounded fine posts once and `chooseDisposalMethod` stops it.

**Negative regression.** Under `standard`, assert no hidden fine and no duplicate posting on repeated Night calls; assert the disabled flag is disclosed if the fix chooses disclosure.

## BEEF-05 — Low

**Finding.** `src/farmbench/tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS` omits live handlers `call_vet`, `pregnancy_check` and `assist_birth` from `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` (handler table around line 1564) and omits the handled `processor_queue` action at `registry-livestock.ts:219`. The agent-facing enum therefore understates reachable recovery actions. Localized schema/documentation drift; no runtime claim.

**Fix.** Add the four action strings to `MANAGE_LIVESTOCK_ACTIONS` (or publish a second `MANAGE_LIVESTOCK_HUSBANDRY_ACTIONS` constant consumed by the tool schema) so advertised actions match the dispatcher's handled set.

**Positive regression.** Read `exportToolSchemas()` and assert `call_vet`, `pregnancy_check`, `assist_birth`, `processor_queue` appear in the advertised enum.

**Negative regression.** Pass an unknown action and assert `VALIDATION_ERROR`/`NOT_FOUND` unchanged; assert no new action silently performs a mutation.

## Verified as current (not findings)

- `src/farmbench/engine/calibrated-livestock.ts#survivorsAfterDays` is called only by `cohortSurvivorProjection` with `advisoryOnly: true`; no death or sale is credited to it.
- `src/farmbench/engine/livestock-nutrition.ts#resetColostrumForYear` clears only neonatal counters and is called from `recordHerdBirth`; adult cow health, condition and disease are untouched.
- `src/farmbench/engine/livestock-movements.ts#IGNORED_MOVEMENT_CLEAR_FLAGS` makes caller `certificateOnFile`/`withdrawalCleared`/`quarantineCleared` flags inert; the only escape is the documented poultry-HPAI unreported path.
- `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock` rejects an upgrading `cullClass` and an early `monthsLate`; caller values can only worsen the quote.
- `src/farmbench/engine/livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES` and `#livestockSaleEnablingTool` give one block vocabulary and one recovery tool per code across outlets.
- `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` enforces integer head, value write-down invariants and zero-value-at-zero-head.
- `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` and `#UNSOUND_LOT_GRADES` block condemned/cull grades at donation and food-bank outlets.
- `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic` consumes `vaccine-efficacy.ts#vaccineEfficacy`, so a fridge excursion can leave zero effective coverage rather than a caller-cleared dose.
