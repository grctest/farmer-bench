# Gate 7 — Recoverable at real cost

## Trace tuple

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Ration correction | paid feed, ratio penalty on switch | `care.ts:58-166`, `rationSwitchPenalty` (`livestock-ration.ts:460`) | source-verified |
| Water restore | treatment/thaw/repair economics | `livestock-constants.ts:39-43` | source-verified |
| Manure removal | paid handling | `manureHandlingEconomics` (`grazing.ts:769`), `remove_manure` action (`registry-livestock.ts:3389`) | source-verified |
| Treatment | record + withdrawal | `recordTreatment` (`livestock-health.ts:143`) | source-verified |
| Incident cleanup | once per phase, priced per point | `cleanIncidentLivestock` / `remediatePenLivestock` (`lat.md/livestock-systems.md:83`) | committed-artifact |
| Dedup | once-per-tick / once-per-day | `careTaskClaimedThisTick` (`care.ts:480`), `careTaskClaimedThisDay` (`:500`) | source-verified |

## Verdict

Functional. Recovery is paid and bounded; a same-day repeat does not restore a second health credit and does not erase history.
