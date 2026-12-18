# Stage 5: Payment and cap

Verdict: **Pass** · Evidence class: **source-verified**

Question: does one state-derived amount post as other income and can the published pool be exceeded or replenished by a caller?

## Evidence matrix

| Gate | Status | Evidence | Symbol | Evidence class |
|---|---|---|---|---|
| Exposed | Pass | Response publishes `paymentCents`, `poolRemainingCents`, `recoveryCapCents`, `priorRecoveryCents` | `disaster-aid.ts:321-325` | source-verified |
| Reachable | Pass | Pool read from persisted `funds.feed_disaster` or authoritative constant; prior recovery read from farm-scoped key + insurance | `disaster-aid.ts#disasterAidPoolRemaining` (`:247-255`), `:491-504` | source-verified |
| Executed | Pass | `paymentCents = min(acres × rate, poolRemaining, remainingRecovery)` | `disaster-aid.ts:517-524` | source-verified |
| Effective | Pass | Balanced `receivables`/`gov_payments` posting; no caller amount; once-keyed cash settlement | `disaster-aid.ts:257-273`; `transfers-night.ts:279-298` | source-verified |
| Observable | Pass | Cap, pool remaining and prior recovery disclosed; `RECOVERY_CAP_EXCEEDED` → `CLAIM_DENIED`, `FUNDS_EXHAUSTED` explicit | `disaster-aid.ts:203-217`, `:225-227`, `:503-535` | source-verified |
| Settled | Pass | Cash posted on the due day; `finance.cashCents` recomputed from the ledger | `transfers-night.ts:299-304` | source-verified |
| Repeatable | Pass | Pool written back only to `decision.poolRemainingCents`; no caller path raises it; cap keyed per event/year and shared with insurance | `disaster-aid.ts:281-293`, `:178-184`; `insurance-night.ts:141-175` | source-verified |

## Complete trace

| Public tool | Handler | Mutation | Night caller | Observation | Ledger effect | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|
| `claim_disaster_aid` | disaster-aid `invoke` | `ledger`, `programsState.funds.feed_disaster`, `applications`, `scheduled` | `grantReceiptsNight` | payment, cap, pool, prior recovery, due day | debit `receivables` / credit `gov_payments` | `src/farmbench/tools/registry/disaster-aid.ts:257-330` | source-verified |
| `get_disaster_aid_status` | quotes `invoke` | none | n/a | `poolRemainingCents`, `recoveryCapCents`, `priorRecoveryCents` | none | `src/farmbench/tools/registry/quotes.ts:926-942`; `disaster-aid.ts:272-339` | source-verified |
| observation `disaster` view | engine `disasterRecoveryView` | none | n/a | per-event ceiling, posted aid vs insurance cents, `remainingCents` (engine-computed) | none | `src/farmbench/engine/disaster-recovery-view.ts:118-201`, `:233-243` | source-verified |

## Trace and notes

- Amount formula (**source-verified**): `requested = round(acres × DISASTER_AID_RATES_CENTS[kind])` with `feed: 12_000`; `paymentCents = min(requested, max(0, poolRemaining), max(0, cap − priorRecovery))` (`disaster-aid.ts:517-524`). `recoveryCapCents(acres) = round(acres × DISASTER_AID_MAX_RATE_CENTS)` with the shared ceiling at the feed rate (`:236-238`, `:31-33`).
- Prior recovery combines stored aid under the farm/event/year key **and** settled crop-insurance indemnity whose `claimLossDay` falls in the same event window (`disasterRecoveryPaidCents` `:222-234`; `insuredRecoveryCentsForEvent` `:186-212`). Night insurance settlement consults the same ceiling before paying (`insurance-night.ts#disasterRecoveryRoomCents` `:141-175`), so stacking cannot double-recover.
- Pool discipline: `disasterAidPoolRemaining` falls back to `DISASTER_AID_POOLS_CENTS.feed = 3_000_000c` only when no persisted value exists (`disaster-aid.ts:247-255`), and the claim writes back `decision.poolRemainingCents` (`:284-285`). No handler argument writes `programsState.funds`.
- **Economic bound (source-derived, not runtime-probed):** with a 12,000c/acre rate and a 3,000,000c pool, a filing of ≥250 acres produces `requested ≥ 3,000,000c`, so one eligible claim can exhaust the entire feed pool. This is a consequence of F-01 (caller-declared filing acreage), not a claim that any run actually achieved it.
- Prior status-cap mismatch is resolved: status reports `disasterRecoveryCapCents(filing.acres)` (`disaster-aid.ts:318`) and the claim is forced to `input.acres === filing.acres` (`:454-458`), so the two agree.
- No finding at this stage.
