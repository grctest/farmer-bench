# Verification

Re-derived on 2026-12-28 against the current `src/` and `lat.md/` tree. No `bun test`, full check chain, live model provider, or public-dispatcher probe was run.

## Evidence classes used

- `source-verified` — every material claim in this report (code read plus, where noted, direct module/schema/handler-level inspection outside the dispatcher).
- `committed-artifact` — not used (no committed artifacts were relied on).
- `runtime-probed` — not used.
- `historical` — not used.

## Audit frame

- Proposed probe seed: `insurance-adjuster-audit-2026-12-28` (no probe executed).
- Ruleset: `realism_v1` defaults (`src/farmbench/engine/run-config.ts:236`).
- Opening: canonical `standard`, 40-acre `F-001`, cash 10,000,000¢, no policies/events.
- Horizon: 365 days (yearIndex 0, days 1–365, 1,460 ticks).

## Prompt-cited anchors

| Anchor | File present | Symbol present | Exported | Live callers |
|---|---|---|---|---|
| `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` | yes | yes | yes | `tools/registry.ts` (`orderedTools`) |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | schema export / tests |
| `src/farmbench/engine/insurance-engine.ts#reportCropLossNotice` | yes | yes | yes | `registry/insurance.ts` `report_crop_loss` |
| `src/farmbench/engine/insurance-engine.ts#insuranceAppealDecision` | yes | yes | yes | `registry/insurance.ts` `appeal_insurance_denial` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | dispatcher / prompt |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | runner |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | finance/insurance handlers, effects |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | runner/validity/tests |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | dispatcher + `runTick` |
| `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | yes | yes | yes | reputation band (not insurance) |
| `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy` | yes | yes | yes | `insurance-night.ts` |
| `src/farmbench/engine/waste-system.ts#pollutionRiderPremiumCents` | yes | yes | yes | waste system (not insurance) |

## Additional symbols traced

- `insurance-engine.ts`: `INSURANCE_ADJUSTER_SERVICE`, `PREVENTED_PLANTING_EVENT_IDS`, `RMA_INSURANCE_DEADLINES`, `INSURANCE_APPEAL_POLICY`, `cropPolicyCoversDay`, `createInsurancePolicy`, `rmaInsurancePremiumCents`, `insuranceGuaranteeCentsPerAcre`, `indemnityCents`, `preventedPlantingCents`, `preventedPlantingCentsForCrop`, `harvestYieldsBefore`, `insuranceSubsidyCents`, `preventedPlantingDedupeKey`, `preventedPlantingPaidKey`, `preventedPlantingClaimKey`, `preventedPlantingAcresKey`, `preventedPlantingCumulativeKey`, `preventedPlantingPolicyAcresKey`, `preventedPlantingAcresBlock`, `settleDuePreventedPlanting`, `insuranceDenialNotice`, `findInsuranceClaimDenial`, `insuranceAppealAlreadyGranted`, `recordedCropLossDay`, `cropClaimReadiness`, `coverageVoidForFilings`, `claimDocumentsFiledForCrop`, `proofOfLossCrop`.
- `non-crop-insurance.ts`: `claimPayoutCents`, `coinsurancePayoutCents`, `claimNoticeMet`, `policyActive`, `nonCropRateForAsset`, `hasInsuredAsset`, `nonCropAssetValueCents`, `nonCropRequiredCents`, `resolveNonCropLoss`, `deriveNonCropLossCents`, `nonCropSettledClaimKey`, `nonCropAnnualPaidCents`, `nonCropAnnualCapCents`, `settleDueNonCropPremiums`, `nonCropPolicyStatus`.
- `finance/insurance-night.ts`: `insuranceBillingNight`, `insuranceSettlementNight`, `claimDenialNotice`, `disasterRecoveryRoomCents`.
- `state/invariants-insurance.ts`: `assertInsuranceState`.
- `tools/registry.ts`: `REQUIRED_TOOL_ARGS`, `CONDITIONAL_REQUIRED_TOOL_ARGS`, `fallbackInputSchema`, `readToolArgKeys`, `mutationToolArgKeys`, `validationSchemaFor`, `availableToolsForState`.
- `tools/registry/observe.ts`: `get_insurance_status`.
- `tools/input-schema-fallbacks.ts`: `TOOL_ARG_KEYS_BY_NAME`, `ALL_TOOL_ARG_KEYS`, `handlerArgSurfaceFor`.
- `runner/dispatcher.ts`: `invokeToolCore` validation and post-call `assertStateInvariants`.

## Registry / schema inspection (runtime module inspection, not a dispatcher probe)

- `TOOL_REGISTRY` counts for the nine tools: `enroll_insurance:1 report_crop_loss:1 claim_prevented_planting:1 appeal_insurance_denial:1 get_non_crop_insurance:1 enroll_non_crop_policy:1 renew_non_crop_policy:1 claim_non_crop_loss:1 get_insurance_status:1`. No placeholders.
- `exportToolSchemas()`: each of the nine appears once.
- Phases: the seven mutations are `M/A/E`; `get_insurance_status` and `get_non_crop_insurance` are `*`.
- `availableToolsForState(standard, phase)`: 9/9 in morning/afternoon/evening; 2/9 (`get_insurance_status`, `get_non_crop_insurance`) at night.
- `validateToolArgs` checks:
  - `report_crop_loss {policyId, lossDay, reportedDay}` → ok; `loss_day` alias → ok.
  - `claim_prevented_planting {policyId, eventId, acres}` → ok; `event` alias → **rejected** (additionalProperties).
  - `appeal_insurance_denial {policyId, claimId}` → ok.
  - `enroll_insurance {action:'cancel', policyId}` and `{action:'renew', policyId}` → **rejected** (`must have required property 'crop'`).
  - `enroll_insurance {crop:'corn', insuredAcres:20}` and with `coverageLevel/unitStructure/fields` → ok.
  - `enroll_non_crop_policy`, `renew_non_crop_policy`, `claim_non_crop_loss` with documented args → ok.
  - `get_non_crop_insurance {policyId, lossDay}` and `{policy_id, loss_day}` → **rejected** (additionalProperties); the exported schema has no `policyId`.
- RMA deadline conversion: `RMA_INSURANCE_DEADLINES = {salesClosingDay:15, acreageReportDay:137, premiumDueDay:168, dec10CutoffDay:285}` (Jan-based 74/196/227/344).

## Handler-level sanity calls (not dispatcher/provider)

1. **C-1:** `enroll_insurance` (year 0, 20 insured acres, 40-acre field) → `report_crop_loss` day 200 → harvest log 0 bu / 40 ac → `insuranceSettlementNight` day 365 night → `settledCents = 1,558,000`, `claimYearIndex = 0`; year 1 `enroll_insurance action=renew` OK, invariants pass; year-1 `report_crop_loss` OK — then `assertStateInvariants` throws `insurance policy POL-Y1 was paid without a covered claim`. (Confirms C-1.)
2. **M-1:** `validateToolArgs(enroll_insurance, {action:'cancel', policyId:'POL-1'})` returns `ok:false` with `must have required property 'crop'`; same for `renew`. (Confirms M-1.)
3. **M-2:** `validateToolArgs(get_non_crop_insurance, {policyId:'BIN-1', lossDay:100})` returns `ok:false` additionalProperties; `get_non_crop_insurance` schema properties contain no `policyId`/`policy_id`. (Confirms M-2.)

These are module/schema/handler-level checks, not a fixed-seed public-dispatcher run; they are not counted as `runtime-probed` benchmark evidence.

## lat.md references

Read in full: `lat.md/information-programs.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/compliance-trade.md`, `lat.md/validity-evidence.md`, `lat.md/invariants.md`, plus `lat.md/lat.md`, root `README.md`, `CHANGELOG.md`.

Consulted (insurance-relevant sections via targeted reads/grep): `lat.md/events-markets.md`, `lat.md/weather.md`, `lat.md/catalog-loaders.md`, `lat.md/providers.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/scheduler.md`, `lat.md/scoring.md`, `lat.md/tools.md`, `lat.md/glossary.md`, `lat.md/error-model.md`, `lat.md/core-primitives.md`, `lat.md/persistence.md`, `lat.md/state-model.md`.

## What remains unverified

- Whether a fixed-seed 365-day public-dispatcher run reaches a terminal state without harness faults.
- Whether the claim/inventory/NAV path is economically viable across seeds (and whether the calibrated premium/indemnity balance is meaningful).
- Whether the committed golden canaries / reference artifacts match current state (not rerun).
- Whether `tests/unit/entity-readiness/contractors-insurance-adjuster.test.ts` (which expects `CLAIM_LATE`) still passes after the `INSURANCE_CLAIM_LATE` change (tests not run).
- The full set of non-test `lat.md/` documents was not read end-to-end; insurance-relevant sections were read or grepped.

---

## Post-implementation verification (2026-12-31)

The original audit verification above is preserved unchanged. Every finding has now been implemented and exercised with the narrowest relevant check; no full suite or directory-wide sweep was run.

### Commands run and results

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/contractors-insurance-adjuster.test.ts` | 21 pass, 0 fail |
| `bun test tests/unit/entity-readiness/contractors-insurance-adjuster-impl.test.ts` | 17 pass, 0 fail (covers C-1, H-1, H-2, H-3, M-1, M-2, M-3, M-4, M-5, L-4, L-5, L-6) |
| `bun test tests/unit/midfixes-contract-insurance.test.ts tests/unit/engine/enh-prevented-planting.test.ts` | 13 pass, 0 fail (renew/lapse, hyphenated prevented-planting recompute, event alias) |
| `bun test tests/insurance-claims.test.ts tests/unit/contractfixes-insurance.test.ts` | 7 pass, 1 pre-existing fail (`tests/insurance-claims.test.ts:151` stale “claim loss day” anchor test; contract anchors to denial day per F16-08, unchanged by this work) |
| `bun test tests/unit/engine/insurance-readiness-fixes.test.ts` | 8 pass, 1 pre-existing fail (RF-5 uses days 300/301 against the converted Dec-10 run day 285) |
| `bun test tests/unit/agent-readiness-wave-h.test.ts` | 12 pass, 2 pre-existing fails (stale deadline kind `insurance_claim_cutoff` and an unrelated driver expectation) |
| `bunx biome check <all touched src + test files>` | exit 0 (warnings only, all pre-existing) |
| `bun run types` (`tsc --noEmit`) | timed out at 120s on this shared machine; recorded as environment-limited |
| `lat check` | 293 pre-existing repo errors; filtered output shows none for the edited `finance-night.md` section or the new test file |
| Ad-hoc schema probe (`validateToolArgs`) | `enroll_insurance` cancel/renew valid; `get_non_crop_insurance` policyId/policy_id valid; `claim_prevented_planting` event/eventId valid |

### Findings still unverified after this pass

- A fixed-seed 365-day public-dispatcher/provider run was not executed (not required by the findings and excluded by the narrow-check rule).
- `bun run types` could not complete within the environment-limited 120-second cap; scoped Biome checks passed.
- The three pre-existing stale tests listed above remain failing and were intentionally left untouched (outside this report's findings).
