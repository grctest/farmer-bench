# 06 — Late-activating seams

**Question:** does a critical alert from a domain that activates late still
reach the merged list?

## What the design says

`lat.md/state-model.md#Active domains` (and
`src/farmbench/engine/active-domains.ts#activeDomains`) defines activation:
`farm` always; `livestock` on a non-empty herd; `apiary`/`bees` on colonies;
`machinery` on machines; `storage` on structures; `manure` on a filed MMP
`initialFiledAt`; `aquaculture` on pond count.
`lat.md/engine-support.md#Zones and spatial readers` says `zoneBriefingAlerts`
flattens zone/pen causes into briefing alerts and `shouldWakeEarlyForAlerts`
wakes a multi-day sleep only for critical zone/pen alerts or an active
withdrawal.

## Which feeds are late-activated (source-verified)

| Domain | Activating state | Alert feed(s) | Emits `critical`? |
|---|---|---|---|
| livestock | non-empty `state.livestock` / new herd | `zoneBriefingAlerts` (`WITHDRAWAL_ACTIVE`, `PEN_HEALTH_ALERT`), `herdWorkAlerts`, `herdHealthAlerts`, `domainObservationAlerts` | yes (`WITHDRAWAL_ACTIVE`, `PEN_HEALTH_ALERT` critical) |
| apiary | `state.apiary.length > 0` | `apiaryAlerts`, `apiaryStorageAlerts`, `beneficialExpiryAlerts` | no |
| aquaculture | pond count > 0 | `waterOpsAlerts`, `fishOutletRefusalAlerts` | no |
| manure | MMP `initialFiledAt` | `manureAlerts` | no |
| machinery | machines list | `automationAssetConditionAlerts`, `workWindowAlerts` | no |

Critical rows in the whole observation come from only four sources (grep of
`'critical'` in the alert-emitting modules): `ZONE_STRESS_ALERT` and
`PEN_HEALTH_ALERT` and `WITHDRAWAL_ACTIVE` in
`engines/zone-observability.ts:721,787,819,835`, and
`cash_flow:payable_wall` in `observe-views.ts:7911`.

## Live evidence (runtime-probed, `--seed 1`)

1. Start: `createRun({ seed: '1' })`, day 1 morning → 18 alerts, no critical.
2. Advance two simulated days with `end_phase`/`end_day` → `day 3 morning`.
3. Activate a new (mid-run) livestock entity with
   `buy_livestock { species: 'sheep', head: 8 }` (`OK`, herd `H-002`).
4. Raise the critical state via a real tool:
   `manage_livestock { action: 'treat', herdId: 'H-002', product: 'wormer',
   doseMlPerHead: 4, route: 'oral', withdrawalTicks: 48 }` (`OK`).
5. `get_observation` → 36 alerts with severities
   `{critical:1, high:3, medium:15, low:17}`, sorted, no duplicate ids.
   The top row is `WITHDRAWAL_ACTIVE:H-002` (critical, `enablingTool:
   manage_livestock`, `zoneAlertType: WITHDRAWAL_ACTIVE`,
   `nativeSeverity: critical`), ahead of the older
   `reserve:feed:H-001` (high) and `farmplan:unfiled` (medium) warnings.
6. Direct reconciliation: `zoneBriefingAlerts(state)` returned 1 row —
   `WITHDRAWAL_ACTIVE:H-002` — and that id is present in
   `observation.alerts` (`missingFromObservation: []`).

`selectPromptAlerts` on this 36-row list keeps the critical alert at index 0
(`criticalRank 0`), so the prompt cap cannot drop it.

## Status

- **Pass for the live seam**: a mid-run activation produces a critical alert
  that is preserved by `zoneBriefingAlerts`, survives the fan-in and ranks
  first.
- **Gap in coverage, not a bug**: the late-activating enterprise domains
  (apiary, aquaculture, manure) never emit a `critical` alert at all, so the
  "critical from a late domain" case is exercised only through livestock
  (`WITHDRAWAL_ACTIVE`/`PEN_HEALTH_ALERT`) and the always-on cash-flow source.
- **Limitation**: the 365-day version of this test was not run (≈15 s per
  simulated day). See [verification.md](verification.md#limitations).
- Evidence class: `runtime-probed` + `source-verified`.

