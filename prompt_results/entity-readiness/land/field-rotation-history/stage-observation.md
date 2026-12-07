# Stage 10: Observation and alerts

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Field status | `observability.ts:1077-1083` `get_field_status` publishes last-4 `fieldHistory` | source-verified |
| Crop quality | `observability.ts:1074-1076` `blightPressure`, `cropQuality` | source-verified |
| Rotation pathogen pressure | `observability.ts:649-654` `rotationPathogenPressure` | source-verified |
| Zone briefing | `realism/zone-observation.ts:36` `zoneBriefingAlerts` → `observe-views.ts:3390` | source-verified |
| Auction read | `land-auctions.ts` / `land-auction` domain | source-verified (tool exists) |
| Notice cap / near-term | `MAX_OBSERVED_NOTICES`, `NEAR_TERM_DEADLINE_DAYS` in `observe-alerts.ts` | source-verified (constants exist) |

Gap (F-05): `get_field_status` publishes the raw bounded `fieldHistory` but not
`zoneHistories`, the numeric `rotationAcceptance.penaltyFactor`, or the
`rotationDiversityIndex`. An agent planning a rotation cannot see the
history-driven penalty before committing (the planting gate returns only
`accepted` + reasons).

Stage 10 verdict: **partially functional**.
