# Findings and fixes

Re-derived on 2026-12-28 from the current tree for
`prompts/plan-prompt/animals-03-beef-cow-calf.md`. Evidence class:
`source-verified`. Runtime behaviour was not re-probed, so no finding is
claimed as a runtime failure, only as a source-level defect or dead seam.

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F-01 | High | `parturition (assist)` is inert against dystocia: `registry-livestock-followups.ts#lambingPrepFollowup` charges 6,000¢ and writes `herd.lambingKitReady`, but `livestock-husbandry.ts#dystociaAtCalving` never reads it (only the invariant does). | In `dystociaAtCalving`, read `herd.lambingKitReady` (and/or a persisted assist prompt) and lower `assistedProbability` / `jackLossProbability` by a bounded factor when ready; alternatively schedule a pre-calving assist the calving handler consumes. Regression: positive — a kit-ready herd with a severe sire/dam ratio has fewer calf losses over seeded draws; negative — same seed without the kit reproduces the unassisted rate. |
| F-02 | Medium | No forward-looking heat-window alert for beef cow-calf: `observe-alerts.ts` emits `herd:heat_window` only for `layer`, `feedlot` and `broiler`. Current-day `thi`/`heatDanger` is published by `herdClimateProjection`, but no advance warning. | Generalise the heat-window loop in `observe-alerts.ts` to cover every grazing/breeding species (especially `beef_cow_calf`), using the same seeded `forecastWeatherWithConfidence` and `HEAT_STRESS_TEMP_C`/THI threshold, naming `manage_livestock action:shelter` and the upcoming breeding window. Regression: positive — a seed with a ≥32 °C forecast within 5 days raises `herd:heat_window:<id>:<day>` for a beef herd; negative — a thermoneutral seed raises none. |
| F-03 | Medium | The 450-day breeding-age floor cannot fire for a purchased beef herd: `buyLivestock` derives `ageDays` only from `purchase_age_days` (absent for `beef_cow_calf`), `adult`, layer/broiler maturity or feedlot weight, so `daysSinceBirth` is never created; `breedLivestock` then falls back to `readinessWindow.minAgeDays` (assumes mature). | Record a deterministic age at purchase for `beef_cow_calf` (add `purchase_age_days` to `animals.json` or derive from `SPECIES_GROWTH_CURVES`), and have `breedLivestock` treat a missing age conservatively instead of assuming maturity. Regression: positive — a beef herd with recorded age 300 returns `BREEDING_NOT_READY` (`under-age`); negative — age 450 passes. |
| F-04 | Medium | The breed handler's rebreeding-interval gate uses lifetime age: `registry-livestock-husbandry.ts#breedLivestock` passes `herd.daysSinceBirth ?? 9_999` into `rebreedingStatus`, while the tick measures from the persisted calving stamp (`daysSinceCalving`). `REBREEDING_TOO_SOON` therefore never fires for beef cows. | Compute `daysSinceCalving` from `herd.colostrum.lastBirthYearIndex/Day` (or `lastFarrowing*`) in `breedLivestock` and pass it to `rebreedingStatus`, matching `livestock-tick.ts`. Regression: positive — a cow that calved 10 days ago is refused with `REBREEDING_TOO_SOON`; negative — the same cow at day 61 is accepted. |
| F-05 | Low | `get_calf_quote` (`tools/registry/quotes.ts:523`) is registered and reachable but documented nowhere under `lat.md/` (no tool-catalog entry, no section). | Add `get_calf_quote` to `lat.md/tool-catalog.md` / `lat.md/tools.md` with its inputs and state-derived quote semantics. Regression: documentation (`lat check`) only. |
| F-06 | Low | The prompt anchor `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#callVetLivestock` is an import, not a declaration; the live symbol is `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` (action table entry `call_vet`). | Correct the anchor/doc link to `engine/livestock/call-vet.ts#callVetLivestock`, or re-export the symbol from the registry module if the anchor must be stable. Regression: static link check. |
| F-07 | Medium | Sire `weaning_weight`/`yearling_weight` EPDs never reach the live per-head growth path: `livestock-detail-tick.ts` calls `advanceAnimalsGrowth(animals, { feedShare, speciesId })` with no `epds`, so `epdGrowthMultiplier` is unreachable; `sireEpdHerdProjection` stores `sireGrowthProjection` but neither growth nor `scoring.ts` reads it. | Thread the herd's resolved sire EPDs into `advanceHerdDetail` → `advanceAnimalsGrowth` (`epds: sireGrowthEpdsFromRecord(...)`), and use `sireGrowthProjection` as a read (or remove it from the injected contract). Regression: positive — a `weaning_weight`/`yearling_weight` sire shifts the same-seed calf growth above a zero-EPD sire; negative — the zero-EPD sire matches the published curve. |
| F-08 | Low | `get_cull_quote` (`quotes.ts:493`) reads caller `avgWeightKg`, `cullClass` and `monthsLate` into `cullPriceCurve` while its description promises a state-derived quote and ignored caller prices. | Derive weight/class/lateness from the named herd (or the species default when no herd) and echo any caller values as `ignoredArgs`; keep explicit overrides only on a clearly labelled hypothetical field. Regression: positive — a real herd quote matches `cullQuoteForHerd`; negative — supplying a 900 kg caller weight does not move the quote. |
| F-09 | Medium | Confined-vs-pasture manure is a dead seam: `grazing.ts#MANURE_CAPTURE_SHARE` (0.95/0.3) and `penManureKgPerDay` are only used by planning helpers; `advanceHerdForTick` adds the full 25 kg/head/day to `herd.manureKg` regardless of housing. | Apply the capture share in `advanceHerdForTick` (or route the housing kind into the herd manure pool) so range/pasture deposition is distinct from stored pen manure, and document the pasture-drop path. Regression: positive — a range herd yields `0.3 × 25` kg/head/day to storage; negative — a confined herd yields `0.95 × 25`. |
| F-10 | Medium | Old-age death for `beef_cow_calf` is not modelled: `SPECIES_GROWTH_CURVES.beef_cow_calf.lifespanDays = 2920` has no live mortality or beef-cull consumer (beef cull class reads only open/BCS). | Add a bounded age-based mortality/senility term in `settleMortality` (gated on a recorded age) and let `cullClassForHerd` return an aged class at `lifespanDays`; pair with F-03's recorded age. Regression: positive — an aged herd above 2,920 d carries a raised mortality/`aged_cow` class; negative — a mature 1,500 d cow is unchanged. |

## Notes

- Prior stub report contents were replaced; only the current tree was used.
- No `bun test`, full check chain, live provider or fixed-seed dispatcher probe
  was run in this pass; every row above is `source-verified`.
- All fixes are localized to the named symbol; none requires schema migration
  except adding an optional age field (F-03) and an optional `lambingKitReady`
  read path (F-01).

## Implementation status (2026-12-30)

All ten findings are implemented and verified by targeted regression tests
(`tests/unit/entity-readiness/animals-beef-cow-calf.test.ts`, suites BC-14 to
BC-17).

| Id | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/engine/livestock-husbandry.ts#dystociaAtCalving` reads persisted `herd.lambingKitReady` and halves both the assisted-delivery probability and conditional loss share (bounded; no-kit path bit-identical). | `BC-14 lambing kit affects dystocia` (positive: fewer losses over seeded draws; negative: no-kit rate unchanged). |
| F-02 | Medium | Implemented and verified (source already covered every species; regression added) | No engine change required: `src/farmbench/engine/observe-alerts.ts` heat-window loops already iterate every herd and use the seeded forecast with `HEAT_BANDS.intakeOnsetC` (32 C) for beef. | `BC-15 forward heat-window alert covers beef` (positive: hot forecast raises `herd:heat_window:H-BEEF:*` with `manage_livestock action:shelter`; negative: thermoneutral forecast raises none). |
| F-03 | Medium | Implemented and verified | `src/farmbench/catalog/data/animals/animals.json` records `purchase_age_days: 300` for `beef_cow_calf`; `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#breedLivestock` now refuses a beef herd with no recorded age (`BREEDING_NOT_READY`, `ageUnknown: true`) instead of assuming maturity. | `BC-16 purchased beef age and rebreeding interval gates` (purchase records 300; age 300 refuses `under-age`; age 450 passes; missing age refuses conservatively). |
| F-04 | Medium | Implemented and verified | `registry-livestock-husbandry.ts#breedLivestock` now derives `daysSinceCalving` from `herd.colostrum.lastBirthYearIndex/Day` (and farrowing stamps) and feeds it to `rebreedingStatus`, matching the tick. | `BC-16` rebreeding test (calved 10 days ago refuses `REBREEDING_TOO_SOON`; calved 61 days ago accepts). |
| F-05 | Low | Implemented and verified | `lat.md/tool-catalog.md` now documents both `get_cull_quote` (state-derived via `cullQuoteForHerd`) and `get_calf_quote` (state-derived via `calfPreSaleQuote`), including ignored caller marks. | `lat check` run; no errors reference the edited `tool-catalog.md` links (the report's remaining errors are pre-existing elsewhere). |
| F-06 | Low | Implemented and verified | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` re-exports `callVetLivestock` so the prompt anchor resolves to a module export. | `BC-17` anchor test (`typeof callVetLivestock === 'function'`). |
| F-07 | Medium | Implemented and verified | `src/farmbench/engine/livestock-cohorts.ts#sireGrowthEpdsFromRecord` exported; `src/farmbench/engine/livestock-detail-tick.ts#advanceHerdDetail` resolves the sire's weaning/yearling EPDs and passes them to `advanceAnimalsGrowth` (with `herd.sireGrowthProjection.multiplier` as a fallback read). | `BC-17` EPD growth test (positive-EPD sire produces a heavier same-seed animal than a zero-EPD sire through `advanceHerdDetail`). |
| F-08 | Low | Implemented and verified | `src/farmbench/tools/registry/quotes.ts#get_cull_quote` now calls `cullQuoteForHerd` for a named herd (species default when no herd) and echoes caller `avgWeightKg`/`cullClass`/`monthsLate` in `ignoredArgs`; `src/farmbench/tools/input-schema-fallbacks.ts` audit entry updated to `echoed`. | `BC-17` quote test (herd quote equals `cullQuoteForHerd`; a 900 kg caller weight does not move it and is echoed). |
| F-09 | Medium | Implemented and verified | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` scales manure accrual by `MANURE_CAPTURE_SHARE` (`ranging` uses range share 0.3, confined 0.95). | `BC-17` manure test (one tick accrues `head * 25/4 * 0.95` confined and `head * 25/4 * 0.3` range). |
| F-10 | Medium | Implemented and verified | `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` adds a bounded senility mortality term when recorded `ageDays >= lifespanDays`; `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` returns `aged_cow` at the published lifespan; `aged_cow` added to `StateCullClass`, `CullClass`, `cullPriceCurve` and `CULL_CLASS_DISCOUNT`. | `BC-17` old-age test (aged herd carries higher mortality and `aged_cow`; 1,500 d herd stays `prime` and unchanged mortality). |

Intentional behaviour changes:
- A purchased `beef_cow_calf` herd now carries a recorded `daysSinceBirth`
  (300 d) instead of none; this makes the 450-day breeding gate live and the
  herd ages normally thereafter.
- Manure accrual into `herd.manureKg` is now weighted by the published
  confined/range capture share instead of always booking the full rate.
- A herd past its published lifespan now carries bounded senility mortality and
  classifies as `aged_cow`.

Verification limits: no fixed-seed 365-day dispatcher probe or profitability
claim was produced; verification is source-level plus the targeted regressions
listed above. Golden/reference artifacts were not regenerated.

