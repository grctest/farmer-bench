# Stage 2 — Coverage

Can the agent enroll calibrated crop and non-crop cover with correct, non-gameable terms?

## Intended behavior

`lat.md/information-programs#Information, programs, and insurance#Insurance` says `enroll_insurance` derives APH, price, premium, subsidy and RMA deadlines from `RMA_CROP_PROFILES`, and non-crop cover encodes coinsurance via `encodeNonCropPolicy` with `COINSURANCE_REQUIRED_PCT`. `lat.md/enterprise-economics#Enterprise economics#Upkeep, insurance, and lending` adds that yield history drives guarantees through `aphYieldFromHistory` and `insuranceSubsidyCents` shares the premium. Probes must show the tool surface binds terms to state rather than trusting caller assertions.

## What works now

- `enroll_insurance` is catalog-bound and deadline-gated. Seed-1 probe with hostile args `{ aph: 999, projectedPriceCents: 999999, premiumRate: 9, coverageLevel: 0.8, insuredAcres: 40 }` returned `aph: 205`, `projectedPriceCents: 462`, `premiumCents: 51400`, deadlines `salesClosingDay 74 / acreageReportDay 196 / premiumDueDay 227 / dec10CutoffDay 344`, with the caller overrides listed in `ignoredArgs` (`src/farmbench/tools/registry/insurance.ts:57-142`). Coverage is restricted to `[65,75,80,85]` (`:75-83`); enrolling after day 74 returns `DEADLINE_PASSED` (`:93-104`). `createInsurancePolicy` now also stores `finalPlantingDay` and `harvestPriceCentsPerBu` from the RMA helpers (`src/farmbench/engine/insurance-engine.ts:134-135`), and `insuranceSettlementNight` uses `rmaHarvestPriceCentsPerBu` (`src/farmbench/engine/finance/insurance-night.ts:11`, `:124`). v1 RF-3 and the residue of v2 RF-5 are closed.
- Non-crop enrollment derives `requiredCents = sumInsured × COINSURANCE_REQUIRED_PCT` and clamps `carriedCents` to `sumInsured` (`src/farmbench/tools/registry/insurance.ts:598-655`, `src/farmbench/engine/non-crop-insurance.ts#COINSURANCE_REQUIRED_PCT`). Seed-1 probe `{ sumInsuredCents: 100, carriedCents: 100, requiredCents: 0 }` stored `requiredCents: 80`; v1 RF-4 is closed. `renew_non_crop_policy` is exposed (`:660`).
- Premiums post at night on the renewal day and lapse is enforced on claims (`src/farmbench/engine/non-crop-insurance.ts#nonCropPremiumCents`, `#policyActive`).

## What is broken / still missing now

- The v2 Critical RF-17 money faucet is closed, but the fix moved discovery burden onto the agent (NEW RF-19). `claim_non_crop_loss` and `get_non_crop_insurance` only pay when a loss can be derived from a recorded incident, an active event on the insured asset, or the asset's book value (`src/farmbench/engine/non-crop-insurance.ts#deriveNonCropLossCents`, `:386-479`); `insuredAssetValueCents` matches `policyId` against real machine/equipment/structure ids (`:387-408`). A probe enrolling `{ policyId: 'NC-BIG', sumInsuredCents: 2_000_000 }` then claiming returned `NO_LOSS_RECORD` — an enrollable policy that can never pay because its id matches no asset. `enroll_non_crop_policy`'s description (`registry/insurance.ts:602-603`) does not say this, and `claim_non_crop_loss`'s per-tool fallback keys omit `incidentId` while `apply_grant` omits `filedDocuments` (`src/farmbench/tools/input-schema-fallbacks.json`).
- `get_non_crop_insurance` is now a quoting tool that also requires loss evidence: a seed-1 probe with `lossCents: 50_000_000` on a 100¢ policy returned `INVALID_AMOUNT` (`registry/insurance.ts:490-585`, `resolveNonCropLoss` at `non-crop-insurance.ts:482-509`). That is correct security behaviour, but the tool name suggests a pure read and the agent may not expect a rejection.

## Exact fixes

- In `src/farmbench/tools/registry/insurance.ts#enroll_non_crop_policy`, validate that `policyId` matches an insured asset id (or require an explicit `assetId` link) and return `UNKNOWN_ASSET` with an enabling hint when it does not; update the description to state that claims require a matching asset, incident, or event.
- Add `incidentId` to the `claim_non_crop_loss` entry and `filedDocuments` to the `apply_grant` entry in `src/farmbench/tools/input-schema-fallbacks.json`, regenerating the fallback schemas.
- Rename or re-document `get_non_crop_insurance` so the loss-evidence requirement is explicit in the tool description.
