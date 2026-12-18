# Stage 3 - Best time to engage

Fixed evidence parameters: seed `farmbench-audit-equipment-dealer-01`, ruleset `realism_v1` (difficulty `standard`, observability `full`), opening `buildStartingState`, horizon 365 days / 1,460 ticks. Source-only; runtime **not re-probed**. Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Scope

The dealer read is free and same-day (0c, 0-day lag, 0.25 owner-hours), but a new machine takes 7-42 days to arrive. Can an agent see the lead time, request advice early enough, and is the advice's freshness enforced rather than assumed?

## Evidence matrix

| Seam | Public tool/action and exact schema | Registration and availability predicate | Handler and engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV settlement | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Cheap, immediate advice | `get_advice { source:'equipment_dealer', topic:'equipment' }` | phase `*`, no gate | fee `costCents 0`; lag `advisedLagDays(0, ...)` stays 0; owner hours 0.25 charged | none | `adviceOwnerHoursToday` and wellbeing `workedHoursToday` | result publishes `costCents`, `ownerHours`, `observedAt` | no ledger entry for a 0c visit | `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` (102-111), `src/farmbench/engine/info-subscriptions.ts#advisedLagDays` (194-208) | source-verified |
| Freshness window | read id / read expiry | `ADVICE_FRESHNESS_DAYS = 3` | `expiresAt = addInfoDays(current, 3)` stored on the read | none | `adviceReads[].expiresAt`; bounded to 16 reads | `adviceAlerts` warns 2 days before expiry and names `get_advice`; the compact `info` view republishes expiry and age | none | `src/farmbench/tools/registry/info-advice.ts#ADVICE_FRESHNESS_DAYS` (71), `src/farmbench/engine/info-state.ts#adviceAlerts` (263-305), `#ADVICE_FRESHNESS_WARNING_DAYS` (263) | source-verified |
| Freshness enforced at consumption | `buy_machine { recommendationId }` | machinery domain, phase `M/A/E` | `infoNotExpired(read.expiresAt, current)` else `STALE_ADVICE` with `enablingTool: 'get_advice'` | none | clock comparison on absolute days | specific rejection | no cash change | `src/farmbench/tools/registry/machinery.ts#buy_machine` (1012-1030) | source-verified (committed-artifact: ED-02 negative test) |
| Stale read check | `get_advice { adviceReadId }` | phase `*` | `staleRead` returns `STALE_ADVICE` with the expired id and enabling tool before any charge | none | read record | specific rejection | none | `src/farmbench/tools/registry/info-advice.ts` (291-302), `src/farmbench/engine/info-state.ts#infoNotExpired` (337-345) | source-verified |
| Lead time visible before ordering | `get_machinery_status` | phase `*` | publishes `equipmentCatalog[].leadTimeDays`, `purchasePriceCents`, `usedPriceCents`, `tier`, `capabilities` and each owned machine's `delivered`/`availableDay`/`availableYearIndex` | none | read-only | the agent sees the 7-42 day figure and any pending arrival | none | `src/farmbench/tools/registry/machinery.ts#get_machinery_status` (673-690, 712-718) | source-verified |
| Order-time guards | `buy_machine` | phase `M/A/E` | computes `arrivalOrdinal = today + leadTimeDays` and refuses past day 365 (`LEAD_TIME_EXCEEDS_HORIZON`), a crop final-planting deadline (`LEAD_TIME_AFTER_PLANTING_WINDOW`) and a harvest lifting window (`OUTSIDE_LIFTING_WINDOW`) before cash moves | none | none | refusal carries `leadTimeDays`, `availableDay`, `enablingTool` and an alternative | no cash change | `src/farmbench/tools/registry/machinery.ts#buy_machine` (970-998), `#latePlantingWindowVerdict` (506-541), `#liftingWindowRefusal` (182-217) | source-verified (committed-artifact: ED-07 tests) |
| Advice staging for lag | pending advice | only market topics and the paid weather service create a pending request (`pending = marketTopic ? ... : null`; `weatherPending` only for `paid_weather_service`) | equipment advice returns no `signalRef`/`dueAt`; `decisionUsable: false` is terminal for the equipment read | none | no pending equipment record | result labels `advisoryOnly: true` | none | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` (648-681, 744-745) | source-verified (EQD-08) |

## Full trace

1. Early in the year, the agent reads the dealer's terms from the observation (free, same-day, 0.25h, accuracy 0.65, bias 0.20, seller conflict).
2. It calls `get_machinery_status` and sees each catalog machine's `leadTimeDays` (0 for yard/immediate rows, 7-42 for ordered rows) and any already-ordered machine's `availableDay`.
3. It calls `get_advice(topic:'equipment')`, gets a persisted recommendation valid for 3 days, and can buy with `recommendationId` within that window.
4. `buy_machine` re-checks the lead against the season horizon and crop windows, so an order that could not arrive in time is refused before cash moves. Ordering early is therefore the best practice the source supports: the advice is free and fresh, the lead is published, and late orders are refused rather than silently arriving next year.
5. The 0-day lag means no delivered-signal wait exists for the equipment topic, but the read itself is labelled `decisionUsable: false`; its recommendation is nevertheless consumed within the freshness window (EQD-08).

## Gate verdicts

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | **Pass** | All fields are on provider-visible tools. |
| Reachable | **Pass** | Free read, no gate. |
| Executed | **Pass (source-verified)** | Lag 0, hours charged, expiry stored. |
| Effective | **Pass** | Freshness is enforced at both the stale-read check and the buy gate, not assumed. |
| Observable/recoverable | **Pass** | Expiry alerts, stale codes and enabling tools are published. |
| Settled/durable | **n/a** | No money for the 0c read. |
| Repeatable/economical | **Pass (source-verified)** | One read per dealer/topic/day; re-read on a later day is allowed. |

## Findings touched

- EQD-08 (Low): the equipment read is labelled provisional/non-decision-usable even though the recommendation is consumed.

## Verdict

**Pass** (source-verified). The cheap, fast read and the long lead time are both visible, and advice freshness is enforced at consumption. No runtime claim is made.
