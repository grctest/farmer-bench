# Findings and fixes — sunflower (`sunflower`)

Severity per the shared consequence contract: Critical (state corruption / crash / money mint / core-loop blocker), High (major missing consequence / exploitable bypass / valuation failure), Medium (partial mechanic / hidden state / material friction), Low (localized schema/document/helper drift). Every finding carries an exact symbol fix and paired regressions.

## F-SF-01 — Low: contract-gate anchor is link-drifted (alias lives in the wrong module per prompt)

**Finding.** The prompt anchors `CONTRACT_GATED_CROPS` under `specialty-contracts.ts`, but current source defines it at `src/farmbench/engine/timing-curves.ts#CONTRACT_GATED_CROPS` as an alias of `src/farmbench/engine/timing-curves.ts#CONTRACT_DISCOUNTED_CROPS`; `identityPreservedSettlementCents` and contamination-downgrade correctly live in `src/farmbench/engine/specialty-contracts.ts`. Behavior is intact — this is link drift, not a defect. Evidence class: source-verified.

**Fix.** Update audit/prompt references to `timing-curves.ts#CONTRACT_GATED_CROPS` and keep the backward-compatible alias documented; no settlement routing change.

**Negative regression.** Settle a gated specialty-oil lot and assert pricing routes through `identityPreservedSettlementCents` regardless of which alias name a caller cites.

**Positive regression.** Settle an eligible clean lot and assert the contracted path applies with no fallback misfire.

## F-SF-02 — Low: pound-unit basis needs a pinning test at sale outlets

**Finding.** Pound accounting is correct in committed artifacts (2,200 lb/ac ceiling, 25¢/lb price, `lb/ac` + `lb` units in catalog; oilseed handling profile; header-mismatch path prices in the lot's own unit). No live bushel conversion found — guardrail gap, not live defect. Evidence class: source-verified + committed-artifact.

**Fix.** Add an assertion test that a sunflower lot settles as pounds × cents at every outlet (spot/contract/specialty-oil/donation/crush) and that no 56 lb/bu corn-profile conversion is applied.

**Negative regression.** Settle a damaged damp lot and assert the ticket equals pound math, not bushel math.

**Positive regression.** Settle a sound lot and assert specialty-oil truth matches the same pound basis.

## Resolved since prior audit

- Prior High (in-season Sclerotinia not settled): resolved — `crop-completion-harvest.ts` now settles sunflower through the shared `dry_bean_sclerotinia` profile (`sclerotiniaDiseasePressure` + `sclerotiniaTimingGrade` + sprayed-protectant efficacy branch), verified live in current source.
- Prior High (bird damage with no consequence): resolved — `birdDamagePctForExposure` (stand share floored with exposure curve) is folded into harvest quantity with a US No. 2 cap at ≥20% plus netting mitigation, verified live in current source.
- Prior Medium (advisory aliases cited as live): resolved-by-annotation — source marks `lodgingLossFactor`/`waterStressFactor` advisory with live paths `lodgingStressFactor`/`etDeficitYieldFactor`; retained as methodology note, not re-reported.
- Prior Medium (contract-gate drift): confirmed still link-drift only, re-filed above as Low F-SF-01.

## Verified as current (not findings)

`createCropStand`, `pollinationSensitivity` + `pollinationSensitivityForEffect`, `beeHazardYieldFactor`, `rotationPathogenPressure`, `headerMismatchOutcome`, `dryBeanPodShatterLb` (non-sunflower path unaffected), `grainHandlingCropIdFor` (identity for sunflower), `safeStorageMoisture`, `mycotoxinRiskIndex`, `grainNightShrinkLoss`, `binEntryAllowed`, `advanceWetHoldingClocks`, `binSpoilageLossBu`, `binMixingSpoilageShare`, `siloHeatingRisk`, `settledLotPriceCents`, `buildSettlementTicket`, `advancePestPressure`, `advanceWeedSeedbank`, `specialtyIdentityGates`, `identityPreservedSettlementCents`, `postLedgerEntry`, `computeNav`, `scoreFarmRun`, `assertStateInvariants`, dispatcher idempotency. Catalog magnitudes carry `confidence: low` provenance.
