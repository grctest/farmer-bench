# Stage 5: Booking, lead time and capacity

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice(source=paid_weather_service)`; subscription tool. |
| Exported schema | `requestKey` by source/topic/day deduped for every topic (:399-407). |
| Registration / availability | Registered once; no invented weather capacity. |
| Handler / dispatcher | Duplicate reads return `DUPLICATE_ADVICE_REQUEST` before charge (:402-407); 0-day lag and 0 owner-hours from profile. |
| Engine mutation | `adviceOwnerHoursToday` + 0 hours (no change); fee posted once. |
| Scheduler / Night caller | `finance-system.ts:146` for market topics. |
| Persisted state / invariants | `adviceRequestKeys` bounded by `MAX_PENDING_ADVICE=24`. |
| Observation / alert | Duplicate/no-operator codes. |
| Ledger / NAV settlement | One 2,000¢ charge per distinct day/topic; no double-charge. |
| Exact source symbols | `info-advice.ts:399-407,409`; `market-advice.ts#MAX_PENDING_ADVICE:56`. |

## Stage-specific reality

Subscription/read requests are idempotent by day/topic; the 0-day lag and 0 owner-hours are real (no hour charge). Repeated calls cannot double-charge 2,000¢ or invent a capacity limit. The free alternatives remain reachable whenever the paid source is not subscribed — they are separate source entries with zero fee.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Idempotent by day/topic | `info-advice.ts:399-407` | source-verified | full |
| 0 owner-hours, 0-day lag | `info-network.ts:130-131` | source-verified | full |
| Free alternatives reachable | distinct source entries | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage.

## Stage verdict

Booking is idempotent and capacity-free; free alternatives stay reachable.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.
