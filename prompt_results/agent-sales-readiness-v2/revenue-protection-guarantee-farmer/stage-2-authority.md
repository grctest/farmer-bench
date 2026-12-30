# Stage 2 — Authority

## Question

Do `RMA_CROP_PROFILES`, `rmaProducerPremiumCentsPerAcre` and `rmaHarvestPriceCentsPerBu` derive price and premium from the catalog, with a caller-supplied price or APH rejected?

## What works

The live path is catalog-backed:

- `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` accepts only a crop key present in `RMA_CROP_PROFILES`, resolves the profile, and rejects unsupported crops with `UNSUPPORTED_CROP`.
- The projected price is taken from `profile.projectedPriceCentsPerBu`; the producer premium is `rmaInsurancePremiumCents` → `rmaProducerPremiumCentsPerAcre(crop, coverage) * insuredAcres`. The policy is then created with `profile.projectedPriceCentsPerBu` and `rmaHarvestPriceCentsPerBu(crop)` stored as `harvestPriceCentsPerBu` by `src/farmbench/engine/insurance-engine.ts#createInsurancePolicy`.
- `insuredAcres` is bounded by persisted field acreage through `insuredAcresAuthority`; unknown field ids return `VALIDATION_ERROR`, and over-reporting returns `INVALID_ACRES`.
- The tool refuses any second active crop policy for the same crop-year (`ALREADY_FILED`) and refuses enrollment after `RMA_INSURANCE_DEADLINES.salesClosingDay`.
- `aph`, `projectedPriceCents`, `premiumRate` and `subsidyPct` are ignored and reported in `data.ignoredArgs`; the envelope therefore tells a caller that those values did not become authority.

This satisfies the core authority requirement: a caller cannot make the policy use an arbitrary price, premium rate or APH. The `rmaHarvestPriceCentsPerBu` path is also live at settlement: `indemnityCentsFromPolicy` reads `policy.harvestPriceCentsPerBu`, which was written from the catalog profile.

## Gaps

1. **Caller-supplied premium and deadline fields are accepted but silently discarded.** The generated schema for `enroll_insurance` includes `premiumCents`, `salesClosingDay`, `acreageReportDay` and `premiumDueDay` (see `src/farmbench/tools/input-schema-fallbacks.ts`), but the handler neither reads them nor adds them to `ignoredArgs`; it always substitutes `RMA_INSURANCE_DEADLINES` and `rmaInsurancePremiumCents`. The values cannot inflate the premium or extend a deadline, but the response hides that they were dropped. This is a fail-closed / honesty gap at the tool boundary (finding F-05).
2. **`premiumCents` is explicitly whitelisted as a read price key** in `PRICE_ARGS_USED_BY_TOOL.enroll_insurance`, yet the handler does not read it. The schema and handler contract disagree.
3. The engine-level `createInsurancePolicy` still accepts arbitrary `aph`, `projectedPriceCents`, `premiumCents` and `deadlines`; that is acceptable for lower-level callers only while the registered tool remains the hard boundary. The tool must keep pinning all four.

## Live caller chain

`enroll_insurance` (`src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`) → `rmaInsurancePremiumCents` → `rmaProducerPremiumCentsPerAcre` (`src/farmbench/engine/calibrated-finance.ts#rmaProducerPremiumCentsPerAcre`) → `createInsurancePolicy` → `rmaHarvestPriceCentsPerBu` (`src/farmbench/engine/calibrated-finance.ts#rmaHarvestPriceCentsPerBu`).

## Status

- Evidence class: `source-verified`; caller-supplied terms are checked in the seed-1 probe in [verification.md](verification.md).
- Outcome: **Works for economic authority; caller terms are not always disclosed or rejected cleanly.**

