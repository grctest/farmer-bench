# Stage 5 — Revenue

Published rate × units, owner-hour conflicts, caps, direct costs, late liability, ledger/NAV for `accept_custom_job` and `record_ancillary_income`. Setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Both revenue tools registered | source-verified | `market-channels.ts:1289`; `finance.ts:2383` |
| Reachable | Requires published offer / published offer for ancillary | source-verified | `custom-job-market.ts:342-345`; `finance.ts:2335` |
| Executed | `acceptCustomJob` posts cash/custom_work; `recordAncillaryIncome` shares `ancillary-income.ts` helpers | source-verified | `custom-job-market.ts:432-526`; `src/farmbench/engine/ancillary-income.ts:8` |
| Effective | Rate/units come from the offer, not caller; phase cap is applied per call (not cumulatively per phase - NEW-01) and season cap applied | source-verified | `custom-job-market.ts:405-415`; `ancillary-income.ts#cappedAncillaryIncomeCents:71` |
| Observable/recoverable | Returned data includes gross, capped, liability, net | source-verified | `custom-job-market.ts:479-545` |
| Settled/durable | One balanced entry; idempotent per offer | source-verified | `custom-job-market.ts:347-353,498-503` |
| Repeatable/economical | Caps bound income; duplicate acceptance refused | source-verified / not re-probed | `custom-job-market.ts:411-415` |

## Trace

- **Tool/schema:** `accept_custom_job` (offerId; caller `completed`, `daysLate`, `hours`); `record_ancillary_income`.
- **Registration/availability:** `M/A/E`.
- **Handler:** `acceptCustomJob`; ancillary handler.
- **Engine mutation:** ledger + custom job state.
- **Scheduler/Night caller:** none required for the revenue posting itself.
- **Persisted state/invariants:** settled records, accepted ids; season remaining cap.
- **Observation/alert:** ancillary cap/dominance alerts via `ancillaryDominanceGuard`.
- **Ledger/NAV:** `cash`/`custom_work` debit-credit; `losses`/`cash` for liability.
- **Source symbol:** `src/farmbench/engine/custom-job-market.ts#acceptCustomJob`, `src/farmbench/engine/ancillary-income.ts#cappedAncillaryIncomeCents`.

## Defects

- **F26-03 (High):** revenue, liability and standing are computed from caller `completed`/`daysLate`; the default is `completed = true`. See findings.

## Verdict

**Partially functional.** Rates and units are published, caps apply, and duplicate acceptance is refused; but completion/lateness are caller assertions, so the settled amount is not proof of delivered service.
