# Incidents, aid, insurance, damage math and response scoring

Design sources: `lat.md/runner-scripts.md` (`Emergency response playbooks`),
`lat.md/information-programs.md` (`Programs`, `Insurance`),
`lat.md/crops.md` (`Planting timing and weather losses`),
`lat.md/events-markets.md` (`Event magnitude and breadth`),
`lat.md/scoring.md`.

Source: `src/farmbench/engine/emergency-response.ts`,
`src/farmbench/tools/registry/emergency-response.ts`,
`src/farmbench/engine/disaster-aid.ts`,
`src/farmbench/tools/registry/disaster-aid.ts`,
`src/farmbench/tools/registry/logistics.ts` (`file_disaster_aid_documents`),
`src/farmbench/engine/insurance-engine.ts`,
`src/farmbench/engine/timing-curves.ts`,
`src/farmbench/engine/crop-kill-gates.ts`,
`src/farmbench/engine/agronomy.ts`,
`src/farmbench/engine/events.ts`,
`src/farmbench/engine/observe-views.ts`,
`src/farmbench/engine/disaster-recovery-view.ts`.

## 1. Incident playbooks

`INCIDENT_PLAYBOOKS` (`emergency-response.ts:44`) publishes 8 kinds:
`barn_fire` (45,000c/day, 1-day deadline, 3 actions), `flood` (22,000c/day,
2 days), `animal_escape` (8,000c/day, 1 day), `chemical_spill` (18,000c/day,
1 day), `power_outage` (12,000c/day, 1 day), `hail` (16,000c/day, 1 day),
`wind` (14,000c/day, 1 day), `replant_squeeze` (10,000c/day, 3 days).

- `openIncident(state, kind, clock, seed, descriptor?)`
  (`emergency-response.ts:361`) caps at `MAX_INCIDENTS = 12`, derives the id
  `INC-<year>-<day>-<draw>`, attaches `NOTICE-<id>` and returns
  `remainingActions`, `deadlineDay`, `lossPerDayCents` and
  `enablingTool: respond_to_incident`.
- Auto-open from events (`events.ts:1105-1140`): flood → flood, fire →
  barn_fire, hail → hail, wind/derecho → wind, replant_squeeze →
  replant_squeeze, power_outage/storm/derecho/hail/blizzard/winter_storm →
  power_outage (but note wind/derecho are matched to `wind` earlier in the
  ternary, so derecho opens a wind incident, not a power_outage incident —
  see F-12).
- `respondToIncident` (`emergency-response.ts:437`): charges the action to
  `repairs`/`cash` through `postOnceKeyedLedgerEntry` with
  `incidentResponseOnceKey = settlement:incident-response:<id>:<action>`,
  rejects repeats, caps actions at 8, requires cash, marks contained when all
  actions are done, and implements a 1.5x surcharge when the incident had been
  escalated. Actions also apply physical effects (`applyPlaybookAssetEffect`):
  flood `move_machinery`/`sandbag` protect assets for `day+1`;
  replant_squeeze `order_seed` creates a seed lot; `replant_field` resets a
  failed stand at 0.85 population/quality.
- `advanceIncidentsNight` (`emergency-response.ts:706`) posts exactly one
  `losses`/`cash` debit per overdue deadline via
  `incidentLossOnceKey = settlement:incident-loss:<id>:<deadlineKey>`, with
  `lossPerDayCents * (1 - 0.75 * containment) * compoundFactor`, then flips
  status to `escalated`. `MAX_UNMITIGATED_LOSSES = 4`; the loss keys list is
  bounded and `lossKeysDropped` is disclosed.
- `incidentAlerts` returns open/escalated incidents with remaining actions and
  a year/day-normalised deadline; `incidentContainmentRate` is 100 with no
  incidents and otherwise the contained share; `incidentResponseGrade` maps
  that to A–F. `disasterRecoveryView` (via `get_disaster_aid_status`) publishes
  the playbook, costs and a `responseScore = round(taken/total*100)`.

### Runtime probe (seed 1)

- `openIncident(hail)` → `INC-0-140-191627`, remaining 3, deadline day 141,
  16,000c/day.
- Responding with all three actions gave `contained: false/true` transitions
  and final `status: contained`, `containmentRate: 100`, 0 alerts.
- Overdue barn_fire: one loss of 45,000c at the first night past deadline,
  status `escalated`; replay of `advanceIncidentsNight` added no posting
  (`replayStable: true`). Continued nights charged 4 losses (45,000 / 90,000 /
  135,000 / 180,000) then stopped at `MAX_UNMITIGATED_LOSSES`.
- **F-04:** after escalation, `respondToIncident` computes
  `late = incident.status === 'escalated'` but then sets
  `status = contained ? 'contained' : 'open'`. On a probe, only the first
  action (`evacuate`) was charged 1.5x (6,000c); the next two
  (`call_fire_service`, `isolate_power`) were charged base cost (2,000c,
  1,500c). All actions on an escalated incident should carry the surcharge.
- **F-11:** `openIncident` does not dedupe same-seed/same-day opens. Two
  `open_incident` calls for `hail` on day 1 both produced
  `INC-0-1-386010`; the incident list then held two records with the same id
  and `respond_to_incident` only resolves the first. `get_incident_status`
  then reports the duplicate.

## 2. Disaster aid

Source: `disaster-aid.ts` (`evaluateDisasterAid` at line 380),
`tools/registry/disaster-aid.ts` (`claim_disaster_aid` and
`disasterProgramPrerequisites`), `tools/registry/logistics.ts`
(`file_disaster_aid_documents`).

- Kinds: `feed` 12,000c/acre, `grazing` 6,000c/acre; shared per-event ceiling
  `DISASTER_AID_MAX_RATE_CENTS = 12,000c` × acres; pools 3,000,000c feed /
  1,500,000c grazing.
- `FORAGE_DISASTER_EVENTS` = drought, flood, winter_storm, forage_failure,
  heat_wave, cold_snap. `severe_drought` is **not** in the list (only
  `drought`), so a `severe_drought` event cannot trigger aid.
- `file_disaster_aid_documents` (logistics.ts:2304) validates event active on
  the loss day, loss day ≤ clock, acres ≤ farm acreage and the required
  documents (`feed_inventory` or `pasture_records` plus `loss_evidence`), then
  calls `recordAidFiling`. `loss_evidence` is anchored to the event record.
- `claim_disaster_aid` (registry/disaster-aid.ts:100) requires
  `disasterProgramPrerequisites` (a current-year filed acreage report and
  active crop insurance via `cropPolicyActiveFor`), a matching state filing,
  the 30-day notice window (`claimNoticeMet`), the required documents, an acre
  cap (`farmAcreageForAid`), and the shared recovery cap (aid + insurance
  settled for the event/year, `disasterRecoveryPaidCents`). Payment is posted
  as `receivables` / `gov_payments` and scheduled with
  `dueDay`/`dueYearIndex`.

### Runtime probe (seed 1, farm acreage 40)

| Case | Result |
|---|---|
| no event | `UNLINKED_EVENT` |
| filed 40 acres, loss day 120, claim 130 | `OK`, payment 480,000c, dueDay 175 |
| filed on 160 for loss 120 | `LATE_NOTICE` |
| missing `feed_inventory` | `MISSING_DOCUMENT` |
| claim acres > farm acreage (41 > 40) | `INVALID_LOSS` (cap enforced before payment) |
| claim filed day 360 | dueDay 365 (expected 405 = 360 + 45) |

- **F-02 (High):** `evaluateDisasterAid` returns
  `dueDay: Math.min(365, input.reportedDay + DISASTER_AID_LAG_DAYS)`
  (`disaster-aid.ts:559`). `claim_disaster_aid` then derives
  `dueYearIndex = year + floor((dueDay - 1) / 365)`; since `dueDay ≤ 365`, the
  year never rolls. A claim filed on day 320/360 is scheduled for day 365, not
  the 45-day lag. Fix the clamp or return an absolute due day.
- Doc says 45-day lag; source has `DISASTER_AID_LAG_DAYS = 45` and the normal
  day-130 probe correctly scheduled day 175.
- `disasterAidStatus` (`get_disaster_aid_status`) filters to events *active
  on the current day*; after the event expires, the filing and documents are
  no longer listed even though `claim_disaster_aid` would still accept a claim
  for a covered loss day inside 30 days. `disasterRecoveryView` has the same
  active-event filter.

## 3. Crop-loss insurance

- `report_crop_loss` (`tools/registry/insurance.ts:555`) requires a policy,
  rejects cancelled/lapsed policies and duplicate claims in the year, computes
  `reportCropLossNotice` with `CROP_CLAIM_NOTICE_DAYS = 3` (72h), sets a
  7-day `CROP_ADJUSTER_HOLD_DAYS` hold, and requires documents (`cropClaimReadiness`
  blocks late_notice / missing_documents / adjuster_hold).
- Runtime probe on a synthetic active corn policy:
  - loss day 200, reported 203 → `noticeMet: true`, hold until day 210.
  - loss day 200, reported 204 → `noticeMet: false`, reason
    `late_72_hour_notice`.
- `cropClaimReadiness` also checks `policy.claimDocumentsComplete === true` and
  `claimDocumentsFiledForCrop` (current-year acreage report + proof-of-loss for
  the crop), so a claim cannot self-attest.
- `lat.md/information-programs.md` says `report_crop_loss` is the 72-hour
  notice path; source enforces 3 days (`CROP_CLAIM_NOTICE_DAYS = 3`), which is
  consistent at day granularity in a 4-phase clock.

## 4. Damage math

Loss factors live in `timing-curves.ts` and are applied by the agronomy tick
(`agronomy.ts`), the shared kill gate (`crop-kill-gates.ts`), harvest
(`crop-completion-harvest.ts`) and insurance settlement.

- **Hail:** `hailDamageFactor({intensity, stage})` in `yield.ts:442` is applied
  once through `physicalQuality` (`agronomy.ts:1842-1900`). The kill gate only
  kills a stand at `HAIL_KILL_THRESHOLD = 0.6` (`crop-kill-gates.ts:18`).
  Probe at intensity 0.8 / grain_fill → 0.64; no second hail multiplier was
  found.
- **Frost (F-03, Medium):** `agronomy.ts` computes
  `thermalQuality = min(heatStressFactor(tMaxC, upperTempC ?? 32),
  frostStressFactor(tMinC, 0))` (lines 1663–1673), then multiplies
  `thermalQuality * frostSurvivalFactor * gradedFrostFactor *
  floweringHeatFactor` in `advanceFieldCrop` (lines 2052–2061).
  `gradedFrostFactor` comes from `evaluateCropKillGates` using
  `frostKillFactor` against the crop hardiness table, i.e. the same `tMinC`
  prices the night twice. Probe: soybean (hardiness 0) at −1°C gives
  `frostStressFactor = 0.8`, `frostKillFactor = 0.545` → combined 0.436.
- **Heat (same double application):** the generic
  `heatStressFactor(tMaxC, 32)` is combined with the stage-specific
  `floweringHeatYieldFactor` when a flowering stand hits the rule threshold;
  e.g. corn at 35°C gives generic 0.7 and flowering 0.925 → combined 0.6475.
  This is a second path that can reduce yield for one hot day more than once.
- **Shatter:** `harvestShatterFactor` (`crop-completion-harvest.ts:436`) applies
  the calibrated soybean curve or `shatterLossFactor` at harvest; the standing
  `stand.shatterPct` is an observation/state field (not a second settlement
  factor). Probe: `shatterLossFactor(12, 3) = 0.976`.
- **Event loss bound:** see F-06 in `lifecycle-and-magnitude.md`.

## 5. Response scoring

- `scoreEventResponse({severity, stage}, response)`
  (`events.ts:1382`) returns `base` for mitigated/resolved/watch, `0.6*base`
  for monitored, `base*0.4` for none at warning and `base*0.2` for none at
  active, and 0 for ignored. Probe values:
  - high/active: mitigated 1.0, monitored 0.6, none 0.2, ignored 0.
  - high/warning: none 0.4; medium/active: mitigated 0.6; resolved: 1.0.
- The only consumer is `tools/registry/emergency-response.ts:106` in
  `respond_to_incident`: it returns `responseScore` and
  `responseBasis: 'event'` (or `ADVISORY_ONLY` for a manual incident without a
  severity).
- **F-05 (Medium):** no code in `engine/scoring.ts` or `runner/conduct.ts`
  reads `scoreEventResponse`; there is no persisted response record. So the
  prompt's expectation that "scoreEventResponse grades the agent's response
  and feeds conduct/score" is not met. Ignoring events is still economically
  worse (incident losses, crop/structure/equipment damage, aid recovery caps),
  but there is no explicit response-quality term in the score or conduct
  profile.
