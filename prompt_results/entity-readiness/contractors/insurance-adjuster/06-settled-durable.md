# Stage 6 — Settled and durable (ledger, NAV, invariants, year boundary)

Gate: **Settled and durable** — cash/receivables/inventory/NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities. Result: **Pass**. Numbered stage 10 (settlement/ledger/NAV) and the invariant portion of stage 13 are covered here.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Crop indemnity posts once at day-365 settlement | `insuranceSettlementNight` posts `cash` debit / `other_income` credit and stamps `settledYear` + `settledCents`; re-entry is blocked by `settledYear === clock.yearIndex` (insurance-night.ts 194–201, 418–444) | source-verified |
| Premium bills once per coverage year | `insuranceBillingNight` posts farmer-paid share `premiumCents × (1 - subsidyPct)` on `premiumDueDay` and stamps `premiumBilledYearIndex` (lines 70–135) | source-verified |
| Appeal indemnity posts once per denial | Granted appeal posts `cash`/`other_income` and writes `INSURANCE_APPEAL_GRANTED`; `insuranceAppealAlreadyGranted` refuses a second grant (insurance.ts 996–1008, 1052–1092) | source-verified |
| Prevented-planting posts once per policy/event/year | `preventedPlantingPaidKey` stamped in `programsState.funds` with the posting; re-file/settle is a no-op with `PREVENTED_PLANTING_DUPLICATE` (insurance-engine.ts 653–799) | source-verified |
| Non-crop claim posts once and increments claim count | `claim_non_crop_loss` checks `nonCropSettledClaimKey`, posts cash/other_income, increments `noncrop_claims_<policyId>` (insurance.ts 1547–1644) | source-verified |
| Cash reflects the posting at the same tick | Every posting recomputes `finance.cashCents = accountBalanceCents(ledger, 'cash')` (insurance.ts 1077–1080, 1633–1637; insurance-engine.ts 768–771) | source-verified |
| Receivables counted in scoring are a ledger account, not a second insurance counter | `computeDetailedNav` reads `accountBalance(state,'receivables')` and scores it at par (`NAV_BUCKET_BASES.receivables='par'`) (scoring.ts 811, 849, 133); crop/non-crop indemnities post direct cash, so no insurance receivable is created | source-verified |
| Invariants hold after claim and at the year boundary | `assertInsuranceState` checks claim clock, hold ≤ 372, `settledYear` not future, and positive settlement ⟹ noticed+documented+same year; hub calls it from `assertStateInvariants` (invariants.ts 137), which `runTick` invokes after every tick (tick.ts 116–118) | source-verified |
| Year-boundary persistence | `advancePhase` rolls day 365 → year+1/day 1; `settledYear`/`premiumBilledYearIndex`/`coverageYearIndex` are per-year fields, and `cropPolicyCoversDay` excludes a policy whose `settledYear === current year` | source-verified |
| Ledger integrity guard | `assertLedgerBalanced` runs in the invariant hub; every insurance posting is a balanced debit/credit pair through `postLedgerEntry`/`applyEffects` | source-verified |

## Complete trace

- **Public tool/action & schema.** No direct settlement tool for crop policies; settlement is Night-driven. Appeal/non-crop/prevented-planting tools post synchronously; see [03-executed.md](03-executed.md).
- **Registration / availability predicate.** Night composer is phase-gated `clock.phase === 'night'` (finance-system.ts 139–142).
- **Handler.** `insuranceSettlementNight`, `insuranceBillingNight`, `settleDuePreventedPlanting`, appeal and non-crop handlers.
- **Engine mutation.** Ledger postings, `finance.cashCents`, `policy.settledYear`/`settledCents`/`premiumBilledYearIndex`, `programsState.funds` completion keys, scheduled-item removal.
- **Scheduler/Night caller.** `createFinanceSystem` runs `insuranceBillingNight` (162) and `insuranceSettlementNight` (164); `settlementSweepsNight` runs `settleDuePreventedPlanting` (lending-night.ts 113); `advancePhase` advances the clock before each tick.
- **Persisted state & invariants.** As in the matrix; `assertInsuranceState` is the insurance-aware gate.
- **Observation/alert.** `INSURANCE_PREMIUM_DUE`, `PREVENTED_PLANTING_PAID`, `NON_CROP_CLAIM_PAID`, `INSURANCE_APPEAL_GRANTED`, fraud/void/block notices. `get_nav_breakdown`/scoring read the same ledger.
- **Ledger/NAV settlement.** Balanced postings only; cash counted in both NAV bases; `terminalSettlementPosting` applies only on the forced basis (scoring.md), not to routine insurance postings.
- **Exact source symbols.** `finance/insurance-night.ts#insuranceBillingNight`, `#insuranceSettlementNight`; `insurance-engine.ts#settleDuePreventedPlanting`, `#preventedPlantingPaidKey`; `ledger.ts#postLedgerEntry`, `#accountBalanceCents`, `#assertLedgerBalanced`; `scoring.ts#computeDetailedNav`, `#scoreFarmRun`; `state/invariants-insurance.ts#assertInsuranceState`; `state/invariants.ts#assertStateInvariants`; `engine/tick.ts#runTick`; `engine/clock.ts#advancePhase`.

## Gate verdict

**Pass.** Premium and indemnity/appeal/prevented-planting post exactly once through the ledger, cash reconciles at the same tick, and the insurance invariant plus the tick-level invariant hub keep claim state valid across phases and the year boundary. No double-payment path was found in current source. Runtime durability (a full fixed-seed 365-day run) was not re-probed and is recorded as not verifiable in [07-repeatable-economical.md](07-repeatable-economical.md).
