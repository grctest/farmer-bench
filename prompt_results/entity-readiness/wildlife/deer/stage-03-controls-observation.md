# Deer - stage 03: control installation, observation and alerts

Covers section-3 stages 5 and 6. Evidence setup: seed `42`, current ruleset, "standard diversified farm", horizon 365; runtime not re-probed.

## Control installation (stage 5)

- Tool `install_wildlife_control` (`src/farmbench/tools/registry/wildlife.ts:114`) is the only registry entry for this action; phase M/A/E; domain `field_work`; schema `schemaWithExtraArgs('install_wildlife_control','field_work',{advisoryOnly:{type:'boolean'}})` (`registry/wildlife.ts:120-126`).
- Handler validates `controlId` (`UNKNOWN_PRODUCT`) and delegates to `installWildlifeControl` (`src/farmbench/engine/wildlife.ts:642`):
  - unknown field -> `UNKNOWN_FIELD` (`wildlife.ts:653`); unknown product -> `UNKNOWN_PRODUCT` (`wildlife.ts:655`);
  - duplicate **active** control -> `DUPLICATE_CONTROL` before cash moves (`wildlife.ts:656-661`);
  - `MAX_WILDLIFE_CONTROLS_PER_FIELD = 4` active -> `RECORD_CAP_EXCEEDED` (`wildlife.ts:139`,`662-664`);
  - `cashCents < cost` -> `INSUFFICIENT_FUNDS` (`wildlife.ts:669-671`);
  - optional payback guard -> `BELOW_ECONOMIC_THRESHOLD` (`wildlife.ts:684-686`).
- Cost `= max(1, round(acres x costCentsPerAcre))` (`wildlife.ts:665-668`); ledger posts `crop_protection` debit / `cash` credit and `finance.cashCents` is re-derived from the ledger (`wildlife.ts:696-728`).
- Suppression: `controlEfficacy` decays with elapsed days and expires after persistence (`wildlife.ts:274-293`); `wildlifeDamageRemainingForSpecies` takes the best single control, never stacking below the best (`wildlife.ts:412-431`); the same function is used in the damage path (`wildlife.ts:526`). Deer fence efficacy 0.78, habituation 0.
- Invariants bound controls/observations and validate ids/days/values (`src/farmbench/engine/state/invariants-extra.ts:521-550`).

## Observation and alerts (stage 6)

- `scout_wildlife` (`registry/wildlife.ts:31`) charges `scoutingCostCents(acres)`, draws `wildlifeObservation`, appends via `recordWildlifeObservation`, posts the fee, and returns `values`, `seamActive`, `damageModelActivated` (`registry/wildlife.ts:59-106`).
- `get_wildlife_status` (`registry/wildlife.ts:163`, phase `*`, read-only) reports observed pressure, age, staleness, last observation, seam, `fieldDamageFactor`, activation notice and per-control recommendations (`registry/wildlife.ts:179-260`).
- `wildlifeAlerts` (`wildlife.ts:808`) surfaces species, pressure and enabling tool (`scout_wildlife` when a control is active, else `install_wildlife_control`), plus a `crop_damage` complaint alert at >=0.55. It is merged into `buildObservationTail` (`src/farmbench/engine/observe-views.ts:3397`) so `buildObservation` publishes it.
- Night consequences: `applyWildlifeNightComplaints` (`src/farmbench/engine/community.ts:1268`) files a bounded `CROP_DAMAGE_COMPLAINT` (max 1/night, `community.ts:38`), called from `applyCommunityComplaintEvents` (`community.ts:1464`) in the Night finance lifecycle (`src/farmbench/engine/finance/lifecycle-night.ts:24`).

## Evidence matrix

| Stage | Public tool/action | Exact schema | Availability | Handler | Engine mutation | Scheduler/Night | Persisted state | Observation/alert | Ledger/NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 5 install | `install_wildlife_control` | fallback + `advisoryOnly` | M/A/E | `registry/wildlife.ts:127` | adds `WildlifeControlRecord`, prunes expired | Night complaint reads pressure | `field.wildlife.controls` | data incl. threshold/net benefit | cash debit, `crop_protection` | `wildlife.ts:642-746` | source-verified |
| 6 scout | `scout_wildlife` | fallback keys | M/A/E | `registry/wildlife.ts:37` | appends observation / may no-op | agronomy tick | `field.wildlife.observations` | returned values + alerts | cash scouting fee | `registry/wildlife.ts:37-108`,`wildlife.ts:752-805` | source-verified |
| 6 status | `get_wildlife_status` | fallback keys | any | `registry/wildlife.ts:170` | none (read-only) | n/a | reads state | pressure/age/stale/damage factor/recommendations | none | `registry/wildlife.ts:163-264` | source-verified |
| 6 alert | (observation tail) | n/a | any | `wildlifeAlerts` | none | every observation build | none | species/pressure/enabling tool | none | `wildlife.ts:808-858`,`observe-views.ts:3397` | source-verified |
| 6 complaint | `respond_to_complaint` (response) | community tool | any | `applyWildlifeNightComplaints` | neighbour standing + notice | Night (`lifecycle-night.ts:24`) | notices, neighbour standing | `communityAlerts` | standing/conduct score | `community.ts:1268-1315`,`1428-1465` | source-verified |

## Verdict

Stage 5: **fully functional** (charge, caps, habituation, suppression all live).
Stage 6: **partially functional** - status/alerts/complaints are live, but `scout_wildlife` can report success without recording anything (finding WLD-deer-H1) and the alert text omits the threshold (WLD-deer-L3).
