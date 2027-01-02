# Stage 5 — Payment and cap

## Scope

One state-derived amount posts as other income and the published pool cannot be
exceeded or replenished by a caller.

## Complete trace

| Trace element | Detail | Source symbol | Evidence class |
|---|---|---|---|
| Public tool | `claim_disaster_aid` | `tools/registry/disaster-aid.ts` (88–335) | source-verified |
| Amount formula | `Math.round(acres × DISASTER_AID_RATES_CENTS[kind])`, clamped by pool and recovery cap | `engine/disaster-aid.ts#evaluateDisasterAid` (539–549) | source-verified |
| Rate source | authoritative `DISASTER_AID_RATES_CENTS` (feed 12000c/acre) | `engine/disaster-aid.ts` (23–29) | source-verified |
| Recovery cap | `disasterRecoveryCapCents(acres) = acres × DISASTER_AID_MAX_RATE_CENTS` minus prior aid + settled indemnity | `engine/disaster-aid.ts#disasterRecoveryCapCents` (261–263); `#disasterRecoveryPaidCents` (247–259) | source-verified |
| Shared recovery key | `disaster_recovery:<event>:farm:<year>` (field-agnostic) | `engine/disaster-aid.ts#disasterRecoveryKey` (203–209) | source-verified |
| Pool read | `funds['<kind>_disaster'] ?? DISASTER_AID_POOLS_CENTS[kind]` | `tools/registry/disaster-aid.ts` (162–166) | source-verified |
| Pool write | writes `decision.poolRemainingCents` back under `<kind>_disaster` | `tools/registry/disaster-aid.ts` (286–296) | source-verified |
| Ledger posting | debit `receivables` / credit `gov_payments` (income account) | `tools/registry/disaster-aid.ts` (260–276) | source-verified |
| Night settlement | `grantReceiptsNight` debits `cash` / credits `receivables` on due day | `engine/finance/transfers-night.ts#grantReceiptsNight` (290–356) | source-verified |
| Tax treatment | `gov_payments` is in the taxable income account list | `engine/tax.ts` (119); `engine/finance/transfers-night.ts#taxableIncomeIncludingPatronageCents` (49) | source-verified |
| Observation | `poolRemainingCents`, `recoveryCapCents`, `priorRecoveryCents` in status; pool capacity/used in recovery view | `engine/disaster-aid.ts` (329–347); `engine/disaster-recovery-view.ts` (322–334) | source-verified |

## Evidence matrix

| Check | Result | Evidence class |
|---|---|---|
| Amount derived from state rate and filing acres | **Pass** | source-verified |
| Caller cannot set the amount or rate | **Pass** — no rate/amount read from input; `amountCents` only comes from `evaluateDisasterAid` | source-verified |
| Pool cannot be exceeded | **Pass** — `Math.min(requested, max(0, poolRemaining), remainingRecovery)` | source-verified |
| Caller cannot replenish the pool | **Pass** — only the claim handler writes the pool key, and it writes the reduced remainder | source-verified |
| Recovery cap includes prior aid + insurance | **Pass** — `storedAidRecoveryCents + insuredRecoveryCentsForEvent` | source-verified |
| Recovery cap is not inflated by double-counted acreage | **Fail** — filing acreage is caller-declared and `farmAcreageForAid` double-counts pasture (FD-03) | source-verified |
| Amount posts as income | **Pass** — `gov_payments` is `type: 'income'` and taxable | source-verified |
| One payment per event survives NAV | **Pass** — receivable is an asset and settled by `grantReceiptsNight` | source-verified |

## Outcome

**Partial.** The pool arithmetic is sound and the amount is state-derived, but the
ceiling protecting both the pool and the per-event cap rests on a caller-declared
filing acreage bounded by a double-counted farm total (FD-03). The income posting is
`gov_payments` (an income account) rather than a literal `other_income` account; both
are taxable, so this is a labelling detail, not a defect.


## Post-remediation status

FD-03 acre ceiling is implemented and verified; see findings-and-fixes.md implementation status.
