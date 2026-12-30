# Stage 10 — Observation and alerts

**Verdict: Partially functional (source-verified).** The bounded history, zone history and lease access are all observable, and the deadline wall includes lease notice/renewal and rent; the rotation penalty factor and diversity index are not published, and `include_zones` is missing from the exported schema.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| `get_field_status` history | `observability.ts:1155-1162` (last 4) | source-verified |
| `get_field_status` rotation pressure | `observability.ts:727-736` | source-verified |
| `get_field_status` `include_zones` | read at `:534`, absent from exported schema | source-verified (defect) |
| Observation zone history | `observe.ts:6192-6204` (`buildObservation:5509`) | source-verified |
| Notice/deadline caps and horizon | `observe-views.ts:138` (`MAX_OBSERVED_NOTICES=100`), `:141` (`NEAR_TERM_DEADLINE_DAYS=3`), `:7691` filter, `:7788-7792` cap | source-verified |
| Lease notice/renewal alerts | `observe-alerts.ts:987-1005` (`lease_notice` → `give_lease_notice`, `lease_renewal` → `get_lease_status`) | source-verified |
| Lease rent alerts | `observe-alerts.ts:1042-1053` (`lease_rent` → `get_upcoming_obligations`) | source-verified |
| `get_lease_status` notice flags | `leases.ts:220-259` (`noticeRequiredDay`, `noticeRecurrenceDay`, `noticeMissed`); tool entry at `:2229` | source-verified |
| `get_land_auctions` | `land-auctions.ts:148-280` (auctions, soil class, parcel features, outcomes, renegotiations) | source-verified |
| `zoneBriefingAlerts` | `realism/zone-observation.ts:53`; wired at `observe-views.ts:7597`; no crop-history alert type | source-verified |

## Trace

| Element | Evidence |
|---|---|
| Observation | `buildObservation` (`observe.ts:5509`), `get_field_status`, `get_lease_status`, `get_land_auctions`, `get_zone_alerts` |
| Deadline wall | `observe-alerts.ts` lease notice/renewal/rent entries within `NAMED_DEADLINE_HORIZON_DAYS` |
| Cap/filter | `MAX_OBSERVED_NOTICES`, `NEAR_TERM_DEADLINE_DAYS` |
| Findings | FH-05, FH-10 |

## Notes

- A hidden deadline is not the problem here: lease notice (185), renewal and rent all appear in the deadline wall with an enabling tool.
- What is hidden is the rotation penalty consequence itself: the agent sees the crop sequence and current pathogen pressure, not the next-crop penalty factor or diversity score.
