# 06 Alerts and standing

## Scope

Do high-pressure sightings raise actionable alerts, do stale sightings stop claiming current pressure, and do crop-damage complaints settle at Night with a real neighbour-standing effect and a recovery path?

## Stage verdict

**Fully functional (source-verified)** — the alert chain and the Night complaint path are both live, bounded and deduplicated, name an enabling tool, and dock a persisted standing value that flows into economy multipliers and scoring. Runtime observation was not re-probed.

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `wildlifeAlerts` and the sunflower bird-exposure alert are appended to `get_observation.alerts` with `basis: advisory-projection`, `settlementInput: false`. |
| Reachable | Pass | Alerts require a seam and a fresh observation; complaints require a fresh pressure ≥ 0.55. |
| Executed | Pass | `buildObservation` → `alertFanIn`; Night: `applyCommunityComplaintEvents` → `applyWildlifeNightComplaints` → `recordNeighbourComplaint`. |
| Effective | Pass | Complaint docks neighbour standing via `complaintStandingDelta('crop_damage', magnitude)` and mirrors reputation; standing feeds `communityStandingMultiplier` / `communityTermsMultiplier` and the NAV standing bucket. |
| Observable and recoverable | Pass | Alert names `install_wildlife_control` (or `scout_wildlife` when a control is active); complaint notice surfaces through `communityAlerts` with `respond_to_complaint`. |
| Settled and durable | Pass | `neighbours[].standing`/`complaints` and complaint records persist; bounded per neighbour; deduped notice key. |
| Repeatable and economical | Source-only | 1 complaint per Night max; same-code 7-day dedupe; no fixed-seed run executed. |

## Evidence matrix

| Element | Public tool / action & schema | Registration / availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| High-pressure alert | `get_observation` (alerts array) | observe entry; every phase | `buildObservation` → `alertFanIn` | none | none (read projection) | reads fresh observation + controls | id `wildlife:<fieldId>`, severity `high` at ≥0.55 else `medium` at ≥0.3, message names top observed species, `enablingTool: install_wildlife_control` or `scout_wildlife` | none | `src/farmbench/engine/wildlife.ts#wildlifeAlerts`, `src/farmbench/engine/observe-views.ts` (~7604) | source-verified |
| Complaint-risk alert | `get_observation` | observe | same | none | none | reads fresh observation | id `wildlife:<fieldId>:crop_damage` at ≥0.55, `requires: install_wildlife_control` | none | `src/farmbench/engine/wildlife.ts#wildlifeAlerts` | source-verified |
| Sunflower bird alert | `get_observation` | observe | `buildObservation` | none | none | reads mature sunflower stand + crow suppression | `crop:bird_damage:<fieldId>` at ≥5% (high ≥15%), enabling tool `harvest_field` when netting is already effective else `install_wildlife_control` | potential yield/grade loss | `src/farmbench/engine/observe-alerts.ts` (~1706–1735) | source-verified |
| Freshness / stale handling | `get_wildlife_status`; observation | order 91.3, phase `*` | `observedWildlifePressureStatus` | none | none | records older than 30 days excluded by `freshWildlifeObservation` | stale → `pressure: null`, `stale: true`; alerts and complaints both require a fresh record | none | `src/farmbench/engine/wildlife.ts#freshWildlifeObservation`, `#observedWildlifePressureStatus` | source-verified |
| Complaint signal | — (Night-internal) | — | `wildlifeCropDamageComplaint` | none | `applyCommunityComplaintEvents` (night) | reads field fresh observation; requires pressure ≥ 0.55 | — | — | `src/farmbench/engine/wildlife.ts#wildlifeCropDamageComplaint` | source-verified |
| Night complaint settlement | — | — | `applyWildlifeNightComplaints` | calls `recordNeighbourComplaint` and appends a notice | Night pass (`communityComplaintsNight` → `applyCommunityComplaintEvents`) | `neighbours[].standing`, `.complaints`, `complaintRecords[]`; notice `NOTICE-WILDLIFE-CROP-DAMAGE-<field>-<year>-<day>` code `CROP_DAMAGE_COMPLAINT` | notice message names neighbour, field and pressure % | standing delta via `complaintStandingDelta('crop_damage', magnitude)`; NAV standing bucket | `src/farmbench/engine/community.ts#applyWildlifeNightComplaints` (~1621), `#recordNeighbourComplaint`, `#COMMUNITY_COMPLAINT_KINDS` | source-verified |
| Bounds and dedupe | — | — | `applyWildlifeNightComplaints` | none | Night | `MAX_WILDLIFE_CROP_DAMAGE_COMPLAINTS_PER_NIGHT = 1`; skips when the same notice id exists or a `CROP_DAMAGE_COMPLAINT` notice is within 7 days | — | one standing hit per notice | `src/farmbench/engine/community.ts` (`MAX_WILDLIFE_CROP_DAMAGE_COMPLAINTS_PER_NIGHT = 1`) | source-verified |
| Recovery path | `respond_to_complaint` | community entry, M/A/E | `communityToolEntries` handler | consumes the complaint notice, funds a priced mitigation, restores bounded standing | — | notice code recognised by `isComplaintNoticeCode` (`CROP_DAMAGE_COMPLAINT` → `crop_damage`) | `communityAlerts` surfaces the notice with `enablingTool: respond_to_complaint` | mitigation cost posts; standing restored | `src/farmbench/engine/community.ts#complaintKindForNoticeCode`, `#isComplaintNoticeCode`, `#communityAlerts` | source-verified |
| Standing downstream | pricing/observation | — | `communityStandingMultiplier` (0.95–1.05), `communityTermsMultiplier`, NAV standing bucket | — | — | `neighbours[].standing` | `get_observation` community report | NAV `environmentalQualityBreakdown` neighbour standing | `src/farmbench/engine/community.ts#communityStandingMultiplier`, `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` | source-verified |

## Trace

1. `wildlifeAlerts(state)` iterates fields with a seam, takes `freshWildlifeObservation`, and compares `observedWildlifePressure` (max of fresh observations) to 0.3/0.55. The alert names the highest-value species from the fresh record and chooses `install_wildlife_control` when no control is active, else `scout_wildlife`.
2. `observe-views.ts` maps those alerts into `alertFanIn` with `basis: 'advisory-projection'`, `settlementInput: false`, so the alert never labels itself a settlement authority.
3. `wildlifeCropDamageComplaint` reuses the same fresh-pressure threshold (0.55) and is called from `applyWildlifeNightComplaints` on the Night pass via `applyCommunityComplaintEvents` (`finance/lifecycle-night.ts` `communityComplaintsNight`).
4. Signals are sorted by pressure then field id and sliced to one per Night; the notice id embeds field, year and day, and any `CROP_DAMAGE_COMPLAINT` notice within 7 days suppresses a new complaint.
5. `recordNeighbourComplaint` selects the nearest sensitive neighbour (or the first), clamps magnitude to 0.5–1.5, computes `complaintStandingDelta('crop_damage', magnitude)` (catalog band scaled by magnitude), applies it monotonically through `adjustNeighbourStanding`, mirrors it to counterparty reputation, and caps complaint history per neighbour.
6. The persisted notice is surfaced by `communityAlerts` and answered through `respond_to_complaint`, which validates the notice/record and posts a priced mitigation.
7. Standing reaches economy via `communityStandingMultiplier` and `communityTermsMultiplier` and the scored NAV bucket, so a wildlife complaint is not cosmetic.

## Findings linked

- None beyond the discovery-side items in 01 (M-62-1, VP-62-2). Alert and complaint chains are consistent.

## Status

- Evidence class: `source-verified`; no runtime probe.
- Outcome: alerts, staleness and Night complaint settlement work end to end.
