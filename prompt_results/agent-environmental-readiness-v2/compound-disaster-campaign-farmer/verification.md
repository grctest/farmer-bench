# Verification

Re-verification on 2026-12-28 against the current `src/` and non-test `lat.md/` tree, with fixed-seed
(`seed 1`) dispatcher probes.

Evidence classes: `source-verified` (file + symbol + wiring read in the current tree) and
`runtime-probed` (real `createRun` → `createSession` → `invokeTool` execution).

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in file | Caller |
|---|---|---|---|---|---|
| `src/farmbench/engine/weather.ts#COMPOUND_DISASTER_CAMPAIGNS` | yes | yes | re-export | 1 | `events.ts`, `registry/events.ts`, `disaster-recovery-view.ts` |
| `src/farmbench/engine/weather.ts#compoundDisasterSchedule` | yes | yes | re-export | 1 | `registry/events.ts`, `observe-views.ts` |
| `src/farmbench/engine/weather.ts#activeCompoundDisasters` | yes | yes | re-export | 1 | `events.ts`, `registry/events.ts` |
| `src/farmbench/engine/events.ts#compoundEventFactor` | yes | yes | yes | 2 | `createEventSystem`, `registry/events.ts` |
| `src/farmbench/engine/events-breadth.ts#eventMagnitude` | yes | yes | yes | 4 | `stockOutImpact`, `eventLossCents`, `summarizeEventBreadth` |
| `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS` | yes | yes | yes | 10 | `openIncident`, `respondToIncident`, `advanceIncidentsNight`, `observe-views.ts` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 4 | `observe.ts`, dispatcher/runner |
| `src/farmbench/engine/events.ts#activeHazardCount` | yes | yes | yes | 2 | `createEventSystem`, `registry/events.ts` |
| `src/farmbench/engine/events.ts#compoundLossFactor` | yes | yes | yes | 1 | `agronomy.ts` |
| `src/farmbench/engine/emergency-response.ts#REPLANT_SEED_UNITS` | yes | yes | yes | 5 | `applyPlaybookAssetEffect` |

New/renamed symbols introduced in the remediation inventory are all present:
`activeHazardCount`, `compoundLossFactor`, `eventMagnitude`, `REPLANT_SEED_UNITS`.

## Cited source files

All six prompt-cited files exist in the current tree:

- `src/farmbench/engine/weather.ts`
- `src/farmbench/engine/weather-compound-disasters.ts`
- `src/farmbench/engine/events.ts`
- `src/farmbench/engine/events-breadth.ts`
- `src/farmbench/engine/emergency-response.ts`
- `src/farmbench/engine/observe.ts`

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/weather.md` → `#Climate regimes` | yes |
| `lat.md/events-markets.md` → `#Events`, `#Event magnitude and breadth` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/tool-domains.md` → `#Schema fallbacks` | yes |
| `lat.md/tool-catalog.md` → `#Info, compliance, and systems` | yes |

Note: `get_disaster_campaign` is not named in any `lat.md` file (only `arm_disaster_campaign` is). See
`findings-and-fixes.md` F11.

## Runtime probes

Tooling: `bun` + `createRun({ seed: '1' })` from `src/farmbench/engine/facade.ts`,
`createSession`/`invokeTool` from `src/farmbench/runner/dispatcher.ts`, and the `advance_one_day` tool.
Probe scripts were run from `/tmp`; they were not added to this report folder.

### Probe A — `wind_hail_flood_replant` at day 4, 14 days

```
get_disaster_campaign (pre-arm) -> {active:false, availableCampaigns:[5]}
arm_disaster_campaign            -> OK costCents=250000, cash 10,000,000 -> 9,750,000
get_disaster_campaign            -> active:true, schedule [wind4, hail5, flood6-7, replant8-10]
day 4..10 stage/hazard/compound:
  d4 wind 1 1 | d5 hail 2 1.25 | d6 flood 2 1.25 | d7 flood 1 1 | d8 replant 2 1.25 | d9-10 replant 1 1
events fired (all compoundFactor=1, rawSeverity present):
  wind 0.65, hail 0.80, flood 0.70, replant_squeeze 0.75
notices: no COMPOUND_EVENT_FACTOR
incidents: 4 auto-opened (wind, hail, flood, replant_squeeze), all escalated after 10 days
```

### Probe B — past `startDay` + `hail_replant_squeeze`

Advance to day 3, then arm `hail_replant_squeeze` with `startDay: 1`:

```
arm_disaster_campaign -> OK costCents=250000 (cash delta -250000)
events fired: day 3 power_outage + replant_squeeze only (day1 hail, day2 wind skipped)
compoundFactor on both: 1.25; notice "2 overlapping hazards; compound loss factor 1.25"
incidents: power_outage (deadlineTick 19), replant_squeeze (deadlineTick 23)
respond get_replant_advice -> OK; order_seed -> OK (seed-replant-0-13-corn qty 100);
respond replant_field -> OK contained=true responseScore=0.6; field cropStand stayed 'none'
respond_to_incident deadlineDay=16 vs incident opened day 3 (alert deadline day 6)
```

### Probe C — provider schema / dispatch validation

```
get_events {action:'summary'} -> VALIDATION_ERROR "must NOT have additional properties"
get_events {action:'chains'}  -> VALIDATION_ERROR
get_events {}                 -> OK []
get_events_summary            -> OK {events:[], count:0}
get_disaster_campaign {campaignId:'hail_replant_squeeze'} -> OK (campaignId ignored)
```

Exported provider schemas:
- `get_disaster_campaign`: `campaignId, days, fromDay, limit, mode, toDay, yearIndex, zone_id` (no `action`).
- `arm_disaster_campaign`: contains `campaignId, eventId, startDay` plus ~40 unrelated generic keys.
- `respond_to_incident`: hand-written closed schema (`incident_id, action, assetIds, asset_ids, dry_run`).

### Probe D — observation surface

```
get_observation with campaign armed -> weather.stormOutlook populated with steps
externalities.activeHazardCount = 0 (before first step)
no alert mentions the armed campaign
```

## Summary

- Prompt source anchors checked: 10; missing: 0; unexported: 0; zero-caller: 0.
- lat.md references unresolved: 0.
- Runtime probes executed: 5 (A–D plus schema export).
- Findings: 3 High, 5 Medium, 4 Low (see `findings-and-fixes.md`).

---

## Implementation verification (2026-12-30)

Targeted commands and results after implementing F1–F12:

| Command | Result |
|---|---|
| `bun test tests/unit/engine/compound-disaster-implementation.test.ts` | 11 pass, 0 fail, 46 expect calls |
| `bun test tests/unit/engine/event-cycle-integration.test.ts -t "compound|hazard magnitude"` | 3 pass, 0 fail, 12 expect calls |
| `bun test tests/unit/wire-canonical-helpers.test.ts -t "replant_field work-order alias"` | 1 pass, 0 fail, 6 expect calls |
| `bun test tests/unit/engine/replant-seed-guard.test.ts` | 2 pass, 0 fail |
| `bun test tests/unit/engine/enh-slice-18b.test.ts -t "disaster campaign arming"` | 1 pass, 0 fail, 3 expect calls |
| `bun test tests/unit/tool-schema-parity.test.ts -t "generated schemas|canonical environmental"` | 2 pass, 0 fail, 335 expect calls |
| `bun test tests/unit/runner/advanced-systems-status-tools.test.ts -t "get_climate"` | 1 pass, 0 fail, 4 expect calls |
| `bunx biome check --write <18 touched files>` | formatted; 0 errors (16 pre-existing warnings) |
| provider-schema probe (`exportToolSchemas`) | `get_events` exposes `action`,`view`; `get_extreme_outlook` exposes `eventId`,`includeDeclaredTrigger`; `get_disaster_campaign` exposes `campaignId`,`startDay`; `arm_disaster_campaign` exposes `campaignId`,`eventId`,`startDay` |

Unrelated pre-existing failures observed while spot-checking, not introduced by this pass:
- `tests/unit/engine/event-cycle-integration.test.ts > a storm drops the grid...` expects a
  `power_outage` incident while the existing derecho mapping opens a `wind` incident.
- `tests/unit/engine/enh-slice-14*.test.ts` fails on a `HOUSING_GUIDE_MATRIX` initialization error.
- `tests/unit/tools/registry-inventory.test.ts > canonical union` lists two extra tools
  (`dispose_residue_failed_lot`, `get_bee_spray_status`) from other work in the tree.

The 365-day NAV counterfactual was not re-run per the operator's time-box directive; the mechanism
and costs are exercised by the targeted regression tests and direct storm-damage probe.
