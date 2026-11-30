# Stage 2: Zero-fee access and real cost

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice(source=neighbour_coffee)`. |
| Exported schema | No subscription argument; fee resolved from state. |
| Registration / availability | Registered once; cash gate applies only to non-zero fees. |
| Handler / dispatcher | `visitCostCents=0` skips the `INSUFFICIENT_FUNDS` guard (:409); `chargeAdviceHours` debits 0.25 hours (:577-600). |
| Engine mutation | Owner-hour counter incremented; no cash posting. |
| Scheduler / Night caller | `advisedLagDays` returns 1 (`info-subscriptions.ts:183-197`); signal delivered D+1. |
| Persisted state / invariants | `adviceOwnerHoursToday`, `adviceReads` persist. |
| Observation / alert | `costCents:0`, `ownerHours:0.25`, `lagDays:1`, `publishedCostCents` returned. |
| Ledger / NAV settlement | No cash ledger entry; owner-hours are the real cost. |
| Exact source symbols | `info-network.ts:59-61`; `info-advice.ts:409,419-429,577-600`; `market-advice.ts#chargeAdviceHours:153`. |

## Stage-specific reality

The source passes the cash gate at 0¢ without a subscription, even at negative cash. It still charges 0.25 owner-hours and applies the 1-day lag. A "free" source that were truly costless would contradict the published profile; here the cost is real but in owner-time, and the 16-hour/day guard returns `NO_OPERATOR` when exhausted (NC-02).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Zero cash gate | `info-advice.ts:409` | source-verified | full |
| 0.25 owner-hours charged | `info-advice.ts:577-600`; `market-advice.ts:153` | source-verified | full — NC-02 |
| 1-day lag from state | `info-subscriptions.ts:183-197` | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- **NC-02 (Medium)** — Zero cash fee is real but owner-hours and lag are charged; "free" needs disclosure.

## Stage verdict

Access is cash-free but not cost-free; owner-hours and lag are enforced.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. NC-01/NC-02/NC-03 (100 bps cap, owner-hour charge, unverifiable economics) remain Medium. Post-remediation context: Idempotency/Night delivery/persisted signal, zero-cost negative-cash blocking and hidden-truth bands resolved. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
