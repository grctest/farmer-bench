# Stage 10 — Settlement, ledger and NAV

**Stage verdict: Partially functional.** Crop premium and indemnity post once through balanced ledger entries and are reflected in cash/NAV on the same Night tick; `settledYear` prevents same-year crop double settlement. Non-crop and PP paths lack equivalent per-loss guards and can mint repeated cash.

## Evidence matrix

| Claim | Evidence class | Source symbol / location |
|---|---|---|
| Every payout/premium uses one balanced `postLedgerEntry` | source-verified | `engine/ledger.ts#postLedgerEntry` :132-191; callers `insurance-night.ts:44-65,245-266`, `insurance-engine.ts:286-302`, `tools/registry/insurance.ts:454-470,817-833`, `non-crop-insurance.ts:634-650` |
| Cash is synchronized from the ledger at every immediate posting | source-verified | `finance.cashCents: accountBalanceCents(ledger,'cash')` at `insurance.ts:479-482,837-842`; `insurance-engine.ts:306-309`; `non-crop-insurance.ts:652-658` |
| Finance runs before scoring in the same tick, so NAV sees the posting | source-verified | `engine/tick.ts#CANONICAL_SYSTEM_ORDER` :26-43 (`finance` index 13, `scoring` 14); `runTick` :99-104 |
| NAV reads cash directly and receivables from the ledger | source-verified | `engine/scoring.ts#scoreFarmRun` :813; raw sums :488, :508; `assembleNav` :542-617 |
| Ledger/cash agreement is validated on every tick and persisted read | source-verified | `engine/state/invariants.ts#assertLedger` :697-711; `engine/tick.ts:102-104` |
| Crop settlement is once per policy per year via `settledYear` | source-verified | `engine/insurance-engine.ts:599-601`; `engine/finance/insurance-night.ts:102,157-161,185-189,196-200,219-223,240-244` |
| Appeal cannot be granted twice for the same denial | source-verified | `engine/insurance-engine.ts#insuranceAppealAlreadyGranted` :518-527 |
| PP scheduled item is removed after payment | source-verified | `engine/insurance-engine.ts:310-312` |
| Non-crop claim increments a claim-count marker but has no per-loss/per-event guard | source-verified | `tools/registry/insurance.ts:834-849`; `engine/non-crop-insurance.ts#nonCropClaimCountKey` :251-254 |
| Duplicate same-day notice ids invalidate state on the next tick | source-verified | `tools/registry/insurance.ts:229,853`; `engine/state/invariants.ts:826-829` |
| Crop claim persists across year boundary with `settledYear` from the prior year; new-year settlement requires a fresh claim | source-verified | `engine/insurance-engine.ts:599-601` (settledYear === yearIndex guard); `cropClaimReadiness` :644-649 (`claimYearIndex !== yearIndex → no_claim`) |

## Complete end-to-end trace

- **Public tool/action + exact schema:** `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`, `claim_non_crop_loss`, `get_insurance_status`.
- **Registration / availability predicate:** M/A/E, no predicate; `exportToolSchemas` exposes each once.
- **Handler:** `insurance.ts:158-263`, :275-379, :391-507, :741-876.
- **Engine mutation:** policy claim fields, `scheduled` items, notices, ledger postings, `finance.cashCents`, `programsState.funds` claim counts.
- **Scheduler / Night caller:** `createFinanceSystem` (`finance-system.ts:86-146`) runs `insuranceBillingNight` (:116) and `insuranceSettlementNight` (:118) on Night; `settlementSweepsNight` (`lending-night.ts:94-116`) runs PP and non-crop premium settlement; `runTick` then runs `scoring` (`tick.ts:26-43`).
- **Persisted state + invariants:** `insurance.policies[].settledYear/settledCents`; notices; ledger postings with `id: POST-…` (:182); `assertStateInvariants` checks ledger balance/cash equality and generic id uniqueness, with no insurance-specific rule.
- **Observation / alert:** `get_insurance_status` policy/claim/premium readouts; notices `INSURANCE_CLAIM_BLOCKED`, `PREVENTED_PLANTING_PAID`, `NON_CROP_CLAIM_PAID`, `INSURANCE_APPEAL_GRANTED`.
- **Ledger / NAV settlement:** `cash` debit / `other_income` credit for indemnity; `insurance` debit / `cash` credit for premium; `fines` debit / `cash` credit for fraud; NAV via `scoreFarmRun`.
- **Exact source symbols:** `TOOL_REGISTRY` → `providerVisibleTools` → `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` → `invokeTool` → `normalizeToolArgKeys` → handler → `postLedgerEntry`/`accountBalanceCents` → `insuranceSettlementNight`/`settlementSweepsNight` → `buildObservation` → `scoreFarmRun` → `assertStateInvariants`.

## Gate assessment

- **Exposed — PASS.**
- **Reachable — PASS.**
- **Executed — PASS for crop settlement (source-verified).**
- **Effective — PARTIAL:** cash/NAV move once for crop; repeated non-crop/PP payouts move cash more than once for one loss.
- **Observable and recoverable — PARTIAL:** notices disclose payouts; no enabling tool links a denial to appeal.
- **Settled and durable — PARTIAL:** crop `settledYear` and appeal grant guard work; duplicate notice ids and uncapped repeats break durability.
- **Repeatable and economical — NOT VERIFIED.**

## Finding links

- **IA-01 (Critical)** invariant crash from duplicate notice ids.
- **IA-02 (Critical)** non-crop repeated payout.
- **IA-03 (Critical)** PP repeated payout.
- **IA-14 (Critical)** indemnity without a covered event.
- **IA-12 (Low)** no insurance-specific invariant validator.
