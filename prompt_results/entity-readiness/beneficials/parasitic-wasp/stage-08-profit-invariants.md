# Stage 8 — Profit, invariants and repeatability

**Verdict: Partially verified. Technical support is present; the source-derived
economics are negative and no fixed-seed year was run.**

## Technical support (source-verified)

| Check | Evidence | Class |
|---|---|---|
| One ledger pair per release | `postLedgerEntry(crop_protection debit, cash credit)` in `releaseBeneficials` (`beneficials.ts:186-199`); no other cash path | `source-verified` |
| Cash is recomputed from the ledger | `accountBalanceCents(ledger, 'cash')` (`beneficials.ts:204`) | `source-verified` |
| Inventory lot decremented once | `consumeBeneficialLot` (`beneficials.ts:214-228`), optional lot only | `source-verified` |
| No NAV double-count | a release is an expense (cash out, crop_protection in), not an asset; `computeNav` reads the ledger and no beneficial asset bucket exists | `source-verified` |
| Invariants cover the record | `assertCropAnimalCareState` (`invariants-extra.ts:517-565`) runs from `assertStateInvariants` (`invariants.ts:151`) and is called on every dispatcher commit (`runner/dispatcher.ts:1660`) and tick (`tick.ts:122`) | `source-verified` |
| Cap is on active releases only | `invariants-extra.ts:539-547` mirrors `isActiveBeneficialRelease` | `source-verified` |
| Ids unique across fields | `uniqueBeneficialReleaseId(taken)` over all fields (`beneficials.ts:175-177`; `core/ids.ts:396`) | `source-verified` |
| Second season persists | the record stays on `field.beneficials`; year change makes it inactive; the cap resets (test `biofixes-beneficials.test.ts:88`); the next release compacts the array to active records (`beneficials.ts:200`) | `source-verified` |

## Economic result (source-derived arithmetic — NOT runtime-probed)

Inputs: corn ceiling 220 bu/ac × 460 ¢/bu = 101,200 ¢/ac gross
(`catalog/data/crops/corn.json`); `corn_rootworm.maxYieldLossPct = 0.25`;
`parasitic_wasp` efficacy 0.4, cost 2,600 ¢/ac, persistence 25 days;
`CROP_STRESS_WEIGHTS.corn` pest sensitivity 0.15.

1. Daily pest quality with and without release, at the floor:
   `q = 0.75 → 1 - (1 - 0.75) × 0.6 = 0.85` (+0.10 for the active day).
2. `seasonQualityIndex` applies the 0.15 pest sensitivity to the mean over
   the season (`phenology.ts:1078`); `applyHarvestCompletion` then scales
   `biologicalYield` by `cumulativeQuality` (`crop-completion-harvest.ts:754`).
3. Single release, 25 days inside a ~142-day corn GDD season (1425 GDD at
   ~10 GDD/day): maximum relative yield gain
   `(0.8176 / 0.80)^0.15 - 1 ≈ 0.33%` → ~336 ¢/ac of gross revenue against
   2,600 ¢/ac of cost (≈ −2,264 ¢/ac).
4. Six releases covering a full season: mean pest quality 0.75 → 0.85 gives
   `(0.85 / 0.75)^0.15 - 1 ≈ 1.89%` → ~1,914 ¢/ac of gross revenue against
   15,600 ¢/ac of cost (≈ −13,686 ¢/ac).
5. A pesticide pass is a competing reference: `corn_rootworm` spray treatment
   is published at 2,600 ¢/ac with efficacy 0.75 (`pests.ts:349-351`) and resets
   the pressure through `sprayControlRecently`; the beneficial release is
   permanently weaker and cannot break even at this yield ceiling.

**Conclusion:** a rational agent selecting `parasitic_wasp` for corn_rootworm
in the audit scenario would lose money in the modelled single-season yield
channel. The exact realized figure depends on the run's weather, soil class,
other quality limiters and the actual days the release window covers — none of
which was simulated here. This is reported as a Medium economic finding
(PW-03), separate from technical support (which passes).

## Fixed-seed reconciliation (not executed)

Recorded coordinates:
seed `parasitic-wasp-audit-2026`, ruleset `realism_v1`, opening `standard`,
horizon 365 days. A two-field differential
(release vs control) of harvested bushels, grade and cash is the required
reconciliation. Because no dispatcher probe was authorized, no numeric result
is claimed.

## Repeatability and durability checklist

| Gate | Result |
|---|---|
| Second season allowed | pass in source; committed cap-reset test |
| State survives tick/phase/year | pass in source; no pruning on tick |
| `assertStateInvariants` holds | pass in source; bounds checked |
| Snapshot hydration keeps the release | pass — `persisted-json.ts` validates `state.fields` without stripping optional fields |
| Economics positive | fail in source-derived arithmetic (PW-03) |
