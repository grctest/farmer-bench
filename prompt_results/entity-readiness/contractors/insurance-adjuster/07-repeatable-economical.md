# Stage 7 — Repeatable and economical (second year, profit, 365-day durability)

Gate: **Repeatable and economical** — a second cycle works, guard paths fail safely, and a fixed-seed 365-day run reaches terminal state without harness faults. Technical support and economic viability are reported separately. Result: **Not verifiable** (source-only; no dispatcher probe authorized). Numbered stages 12 (profit/repeatability) and 13 (365-day durability) are covered here; the invariant half of stage 13 is in [06-settled-durable.md](06-settled-durable.md).

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Second year requires renewal before coverage | `action=renew` restores coverage only when `day <= policy.salesClosingDay` and stamps `coverageYearIndex = current year`, `coverageStartDay = day`; `cropPolicyCoversDay` refuses a policy with a different `coverageYearIndex`, cancellation, or a pre-start loss (insurance.ts 239–293; insurance-engine.ts 237–249) | source-verified |
| Settlement marks the year so it cannot pay twice | `settledYear` stamped at day-365 settlement; re-entry skipped in `insuranceSettlementNight` (lines 194–201) | source-verified |
| Guard paths fail safely (source-verified) | Unknown policy, duplicate, missing documents, late notice, lapsed/cancelled policy, unlinked event, invalid acres and lot refusal all return specific codes with unchanged state (insurance.ts handlers) | source-verified |
| Fixed-seed 365-day run reaches terminal state | Not re-probed; no dispatcher probe authorized. `runTick`/`advancePhase` roll day 365 → year+1/day 1 and `assertStateInvariants` runs each tick (tick.ts 83–119, clock.ts 100–131) | not probed |
| Premium vs indemnity reconciled over a full season | Premium is billed once at day 227; indemnity settles at day 365 from policy terms and harvest log. No numeric reconciliation was computed because no run was executed | not verifiable |
| Denied-and-appealed claim path exercised | Not possible in the current source (INS-A2); the authoritative denial is only written on the terminal Night tick, so a denied-and-appealed recovery cannot be part of any 365-day path | source-verified |
| Reference profitability as a proxy | Deliberately not used; the committed reference baseline reports all seeds unprofitable (`lat.md/validity-evidence.md`), and the prompt forbids inferring entity value from a scripted reference or one seed | committed-artifact (not used as evidence of viability) |
| Standing is neutral; no reputation-linked economics to repeat | `INSURANCE_ADJUSTER_SERVICE.standingNeutral = true`; no reputation call in insurance handlers | source-verified |

## Complete trace

- **Public tool/action & schema.** `enroll_insurance action=renew|cancel`, `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`, non-crop enroll/renew/claim, `get_insurance_status`.
- **Registration / availability predicate.** M/A/E; no domain/state gate (see [02-reachable.md](02-reachable.md)).
- **Handler.** Renewal/cancellation and once-only claim guards as in the matrix.
- **Engine mutation.** Policy `coverageYearIndex`/`coverageStartDay`/`status`; per-year completion keys; ledger postings.
- **Scheduler/Night caller.** `advancePhase` year rollover; `createFinanceSystem` day-365 settlement; `settlementSweepsNight` prevented-planting.
- **Persisted state & invariants.** `assertInsuranceState` validates `settledYear`, `coverageYearIndex`, `premiumBilledYearIndex` against the current clock year; hub runs after every tick.
- **Observation/alert.** `get_insurance_status` shows per-policy coverage and claim state; deadlines via `observe-alerts.ts`.
- **Ledger/NAV settlement.** Cash/NAV post once per year; no insurance receivable created; scoring reads the ledger (see [06-settled-durable.md](06-settled-durable.md)).
- **Exact source symbols.** `tools/registry/insurance.ts#enroll_insurance` renew branch; `insurance-engine.ts#cropPolicyCoversDay`, `#policyDeadlineDay`; `engine/clock.ts#advancePhase`; `engine/tick.ts#runTick`; `finance/insurance-night.ts#insuranceSettlementNight`; `scoring.ts#scoreFarmRun`.

## Gate verdict

**Not verifiable.** Technical support is source-verified for renewal, once-only settlement, safe failures and per-year state; the appeal sub-loop is not executable (INS-A2). Economic viability is explicitly not established: no fixed-seed season was run, no premium/indemnity reconciliation was computed, and the appeal-dependent recovery path is source-blocked. A future authorized probe should use one declared seed, ruleset `standard`, the default opening, a 365-day horizon, and must not treat a scripted reference or a single seed as proof of entity profitability.
