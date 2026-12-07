# Goose - stage 03: control installation, observation and alerts

Covers section-3 stages 5 and 6. Evidence setup: seed `42`, current ruleset, "standard diversified farm", horizon 365; runtime not re-probed.

## Control installation (stage 5)

- `install_wildlife_control` (`src/farmbench/tools/registry/wildlife.ts:114`) is the only registry entry; M/A/E; `field_work`; schema `schemaWithExtraArgs(...,{advisoryOnly:{type:'boolean'}})` (`registry/wildlife.ts:120-126`).
- `installWildlifeControl` (`src/farmbench/engine/wildlife.ts:642`): `UNKNOWN_FIELD` (`:653`), `UNKNOWN_PRODUCT` (`:655`), `DUPLICATE_CONTROL` (`:656-661`), `RECORD_CAP_EXCEEDED` at 4 active (`:139`, `:662-664`), `INSUFFICIENT_FUNDS` (`:669-671`), `BELOW_ECONOMIC_THRESHOLD` (`:684-686`).
- Cost `max(1, round(acres x costCentsPerAcre))` (`:665-668`); ledger `crop_protection` debit / `cash` credit (`:696-728`).
- Goose-targeting controls: `bird_netting` (0.7, 120 d, habituation 0.0005 -> ~0.64 by expiry) and `repellent` (0.38, 30 d, 0.009 -> ~0.11 by expiry); `controlEfficacy` (`:274-293`), best-single suppression `:412-431` shared with damage (`:526`).
- Invariants: `state/invariants-extra.ts:521-550`.

## Observation and alerts (stage 6)

- `scout_wildlife` (`registry/wildlife.ts:31`) charges `scoutingCostCents(acres)`, records a noisy `wildlifeObservation`, posts the fee, returns `values`, `seamActive`, `damageModelActivated` (`registry/wildlife.ts:59-106`).
- `get_wildlife_status` (`registry/wildlife.ts:163`, `*`, read-only) reports observed pressure, age, staleness, seam, damage factor, activation notice and control recommendations (`:179-260`).
- `wildlifeAlerts` (`wildlife.ts:808`) exposes species, pressure and enabling tool, plus a `crop_damage` complaint at >=0.55; merged into `buildObservationTail` (`src/farmbench/engine/observe-views.ts:3397`).
- Night: `applyWildlifeNightComplaints` (`src/farmbench/engine/community.ts:1268`) files a bounded `CROP_DAMAGE_COMPLAINT` (max 1/night, `community.ts:38`) from `applyCommunityComplaintEvents` (`community.ts:1464`) in `finance/lifecycle-night.ts:24`.

## Evidence matrix

| Stage | Public tool/action | Exact schema | Availability | Handler | Engine mutation | Scheduler/Night | Persisted state | Observation/alert | Ledger/NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 5 install | `install_wildlife_control` | fallback + `advisoryOnly` | M/A/E | `registry/wildlife.ts:127` | adds control record, prunes expired | Night complaint | `field.wildlife.controls` | data incl. threshold/net benefit | cash debit, `crop_protection` | `wildlife.ts:642-746` | source-verified |
| 6 scout | `scout_wildlife` | fallback keys | M/A/E | `registry/wildlife.ts:37` | appends observation / may no-op | agronomy tick | `field.wildlife.observations` | returned values + alerts | cash scouting fee | `registry/wildlife.ts:37-108`,`wildlife.ts:752-805` | source-verified |
| 6 status | `get_wildlife_status` | fallback keys | any | `registry/wildlife.ts:170` | none | n/a | reads state | pressure/age/stale/factor/recommendations | none | `registry/wildlife.ts:163-264` | source-verified |
| 6 alert | (observation tail) | n/a | any | `wildlifeAlerts` | none | every observation build | none | species/pressure/enabling tool | none | `wildlife.ts:808-858` | source-verified |
| 6 complaint | `respond_to_complaint` | community tool | any | `applyWildlifeNightComplaints` | standing + notice | Night | notices, standing | `communityAlerts` | conduct score | `community.ts:1268-1315` | source-verified |

## Verdict

Stage 5: **fully functional** (charge, caps, habituation, suppression live).
Stage 6: **partially functional** - status/alerts/complaints live; `scout_wildlife` can report success without recording (WLD-goose-H1) and the alert omits the threshold (L3).
