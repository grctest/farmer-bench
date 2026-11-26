# Stage 6 — Pricing and reputation

**Stage verdict: Partially functional.** Premiums, indemnities, appeal amounts and non-crop losses are all catalog/state-derived with whole-cent rounding, and no standing band can override money. But yield shortfall is computed with a zero-planting fallback that lets a 1-acre policy mint a full guarantee, and `yearIndex` is caller-controlled hidden state.

## Evidence matrix

| Claim | Evidence class | Source symbol / location |
|---|---|---|
| Crop premium is catalog-derived from RMA profile and coverage; caller `aph`/`projectedPriceCents`/`premiumRate`/`subsidyPct` are ignored | source-verified | `tools/registry/insurance.ts:78-79,109-136`; `engine/insurance-engine.ts#rmaInsurancePremiumCents` :144-153; `engine/calibrated-finance.ts#rmaProducerPremiumCentsPerAcre` :177-187 |
| Subsidy uses a fixed 48% and `insuranceSubsidyCents` requires whole cents | source-verified | `tools/registry/insurance.ts:130`; `engine/insurance-engine.ts#insuranceSubsidyCents` :239-250; `engine/finance/insurance-night.ts:37-43` |
| Indemnity is computed from persisted harvest log/standing crop and harvested price | source-verified | `engine/finance/insurance-night.ts:105-125`, :178-183; `engine/insurance-engine.ts#indemnityCents` :165-173 |
| **Zero planted acres yields `actualBuPerAcre = 0`, so full guarantee is paid; fraud guard permits up to 1 acre** | source-verified | `engine/finance/insurance-night.ts:119` (`actualBuPerAcre = plantedAcres > 0 ? ... : 0`), :126-129 (`> Math.max(1, plantedAcres) * 1.05`), :178-183 |
| Appeal payout is the state-derived denied amount, not caller `deniedCents` | source-verified | `tools/registry/insurance.ts:424-432` (engine input from `denial.deniedCents`), :440-446 (ignored args); `engine/insurance-engine.ts:369` |
| Non-crop loss hint is clamped to recorded loss and policy sum insured | source-verified | `engine/non-crop-insurance.ts#resolveNonCropLoss` :522-550; `#claimPayoutCents` :118-141; `engine/non-crop-insurance.ts:130-140` caps recovery at carried/sum insured |
| Non-crop rate, carried sum and required coinsurance are state/engine-derived | source-verified | `tools/registry/insurance.ts:642-658`; `engine/non-crop-insurance.ts#nonCropRateForAsset` :410-415, `COINSURANCE_REQUIRED_PCT` :60 |
| All money fields are whole cents | source-verified | `engine/insurance-engine.ts:249` (`isSafeInteger`), `engine/non-crop-insurance.ts#encodeNonCropPolicy` :272-295, `engine/ledger.ts#postLedgerEntry` :143-190 |
| No standing/reputation/credit-band input reaches any insurance payout | source-verified | search of `insurance-engine.ts`, `non-crop-insurance.ts`, `insurance-night.ts`, `tools/registry/insurance.ts` for standing/reputation/rating symbols: none |
| `yearIndex` is caller-controlled on notice and appeal | source-verified | `tools/registry/insurance.ts:172-174`, :395-397; persisted at `engine/insurance-engine.ts:612` |

## Complete end-to-end trace

- **Public tool/action + exact schema:** `enroll_insurance` with ignored price keys; `report_crop_loss` with `yearIndex`; `appeal_insurance_denial` with ignored `deniedCents`; `claim_non_crop_loss` with hint `lossCents`; `get_non_crop_insurance` with ignored `sumInsuredCents`, `rate`, `carriedCents`, etc. (`insurance.ts:601-612`).
- **Registration / availability predicate:** M/A/E, no availability predicate; exported via `exportToolSchemas`.
- **Handler:** `insurance.ts:67-146`, :158-263, :391-507, :741-876.
- **Engine mutation:** policy terms (APH, projected price, harvest price, premium, deadlines) derived from `RMA_CROP_PROFILES`; ledger cash updated to `accountBalanceCents(ledger,'cash')` after each immediate payout.
- **Scheduler / Night caller:** premium and indemnity Night; no scheduler.
- **Persisted state + invariants:** policy claim fields and `settledYear/settledCents`; ledger postings; `assertStateInvariants` reconciles ledger cash to `finance.cashCents` (`invariants.ts:699-701`) but does not bound indemnity to observed loss.
- **Observation / alert:** `get_insurance_status` returns `totalPremiumCents`, decoded non-crop policies and premiums; notice messages include paid amounts.
- **Ledger / NAV settlement:** `postLedgerEntry` enforces balance (`ledger.ts:155-159`); `scoreFarmRun` reads `finance.cashCents` and `receivables` (`scoring.ts:488,508,813`).
- **Exact source symbols:** `TOOL_REGISTRY` → `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` → `invokeTool` → `normalizeToolArgKeys` → `enroll_insurance`/`report_crop_loss`/`appeal_insurance_denial`/`claim_non_crop_loss` → `rmaInsurancePremiumCents`/`indemnityCents`/`claimPayoutCents`/`insuranceAppealDecision` → `insuranceBillingNight`/`insuranceSettlementNight`/`settlementSweepsNight` → `buildObservation` → `postLedgerEntry`/`accountBalanceCents` → `scoreFarmRun` → `assertStateInvariants`.

## Gate assessment

- **Exposed — PASS.**
- **Reachable — PASS.**
- **Executed — PASS** for pricing arithmetic (source-verified).
- **Effective — PARTIAL:** caller economics are correctly ignored; the unplanted-acre fallback mints indemnity without a loss.
- **Observable and recoverable — PARTIAL:** `ignoredArgs` discloses rejected caller prices; `yearIndex` is hidden state with no readout of mismatch.
- **Settled and durable — PARTIAL:** integers and balanced postings hold; no invariant ties indemnity to a covered event.
- **Repeatable and economical — NOT VERIFIED.**

## Finding links

- **IA-14 (Critical):** unplanted 1-acre policy pays full guarantee.
- **IA-11 (Medium):** caller-controlled `yearIndex` desynchronizes claim year from notice year.
- **IA-09 (Medium):** no standing/reputation consequence (standing-neutral).
