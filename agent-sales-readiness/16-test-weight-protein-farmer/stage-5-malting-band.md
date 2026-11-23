# Stage 5 — Malting band

The suspected dead seam is not dead. `maltingBarleyQuality` has a live production caller at harvest, sets both the lot grade and a value factor that reaches book value, and the specialty sale tool pays an explicit in-spec premium (+150¢/bu) versus a feed discount (−40¢/bu). The real finding is the inverse of the suspicion: the premium is *reachable by caller assertion* when a barley lot has no state-derived protein spec, which the published claim "a claim without spec is rejected instead of paid as malting" does not cover.

## What works

- `maltingBarleyQuality` (`src/farmbench/engine/crop-quality.ts#maltingBarleyQuality:665-703`) enforces protein 9–12.5%, moisture ≤13.5%, germination ≥95 and `cumulativeQuality ≥ 0.75`; accepted lots get `grade: 'malting'` and `valueFactor` clamped to 0.95–1.08 (peaking at protein ≈11%), failures get `grade: 'feed'` and 0.65–0.8. [[lat.md/crops#Crop quality and rotation memory]]
- Its live caller chain: `crop-completion.ts:927` → `malting.valueFactor` → `maltingFactor` → `settledValueFactor` (`:1071`) → `valueCentsPerUnit = base_price × settledValueFactor` (`:1102-1104`); `malting.grade` → lot `grade` (`:1093`). Other references are unit tests (`nutrient-credits-quality.test.ts:276-284`, `agronomy-environment-depth.test.ts:460-467`, `crop-protection-harvest-mistakes.test.ts:295-302`, `protection-harvest-dispatcher.test.ts:562-568`). [[lat.md/enterprise-economics#Chains and sale paths]]
- `settle_specialty_contract` opens the malting branch on `contractKind === 'malting_barley' || 'barley' || input['malting'] === true` (`tools/registry/markets-specialty.ts:824-827`), reads `lot.harvestReport.proteinPct`, `lot.moisturePct` and `report.germinationPct` as authoritative (`:833-861`), ignores caller-supplied spec when state values exist (`:834-842`), and pays `maltingBarleySettlementCents` with `contractPrice = price + 150¢` or `feedPrice = price − 40¢` (`:905-916`; helper at `specialty-contracts.ts:312-333`).
- The premium posts to cash: `postSpecialtySettlement` books `cash debit / crop_sales credit` and recomputes `finance.cashCents` (`markets-specialty.ts:1051-1086`). [[lat.md/marketing-channels#Specialty contracts]]
- `GRADE_DISCOUNTS` gives `malting: 0` and `feed: 0.12` (`market-sale-paths.ts:22-37`), so a feed lot is docked even before the explicit feed discount on the contract path.

## What is broken or missing for an AI agent

- **`maltingContractClaimStatus` falls back to caller values.** When `report.proteinPct` is absent, the handler uses `input['proteinPct']` (`markets-specialty.ts:843-861`), and the helper accepts any finite values in band (`specialty-contracts.ts:270-308`). For a barley lot harvested without N (no `harvestReport.proteinPct`, grade `feed`, `crop-completion.ts:935-939`), an agent can call `settle_specialty_contract` with `malting:true, proteinPct:11, moisturePct:12, germinationPct:98` and capture the +150¢/bu premium against a `feed`-graded lot.
- **`passedSpec` is caller-controlled without a contract.** `usesPersistedGates` is false unless a signed contract or `lot.specialtyIdentity` exists (`markets-specialty.ts:703-712`), in which case `passedSpec = input['passedSpec'] === true` (`:710-712`) and `specsMet` trusts it (`:862-863`).
- `MALTING_PREMIUM_CENTS_PER_BU` is a fixed constant (150¢) with no catalog/calibration entry, and the accepted-band `valueFactor` saturates at 1.08 for every in-band protein, so there is no fine-grained protein→price gradient within 9–12.5% (only in-band vs feed). [[lat.md/validity#Calibration and performance]]

## How to fix

- Reject the sale with `MALTING_SPEC_REQUIRED` whenever the lot lacks a state-derived `harvestReport.proteinPct`/`germinationPct` (and `lot.moisturePct`), instead of falling back to `input['proteinPct']` at `markets-specialty.ts:844-860`; add a regression test that a no-N barley lot cannot claim the malting premium.
- Require `usesPersistedGates` (a signed contract or persisted `specialtyIdentity`) before honouring `passedSpec`, or remove the caller `passedSpec` branch.
- Publish the premium/discount constants from the catalog under a calibration band, and make `maltingBarleyQuality.valueFactor` a smooth function of protein so high- and low-in-band lots price differently.

## Evidence

Source-verified: `crop-quality.ts:665-703`; `crop-completion.ts:902-940,1067-1104`; `markets-specialty.ts:703-712,821-948,1051-1086`; `specialty-contracts.ts:263-333`; `market-sale-paths.ts:22-37,195-196`; full caller traces across `src/` and `tests/`. Fixed-seed A/B probe unavailable (F-09).
