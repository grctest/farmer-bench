# 01 Orientation

## Scope

Does status expose design capacity, freeboard, fill fraction, MMP cadence and turn-due state?

Docs: `lat.md/environmental-systems.md#Manure storage and valorization`,
`lat.md/environmental-systems.md#Manure management`,
`lat.md/weather.md#Daily weather`.

Source: `src/farmbench/engine/manure-storage.ts#manureAlerts`,
`src/farmbench/engine/manure-storage.ts#daysToFull`,
`src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries`,
`src/farmbench/engine/manure-management.ts#manureStorageAnimalUnits`,
`src/farmbench/engine/manure-management.ts#mmpCadenceStatus`.

## What works (runtime-probed)

After `manage_manure action=register` (5,000 kg pit) and a Night fill on seed 1,
`manage_manure action=status` returned:

| Field | Value |
|---|---|
| `facilities[0].capacityKg` | 5000 |
| `facilities[0].levelKg` | 4600 |
| `facilities[0].fillFraction` | 0.92 |
| `facilities[0].freeboardKg` | 400 |
| `facilities[0].daysToFull` | 200 |
| `dailyGenerationKg` | 2 (`generationEstimator: calibrated_per_head`) |
| `nightFillKg` | 0 (`nightFillEstimator: herd_pool_delta`) |
| `haulsThisYear` / `haulLimitPerYear` | 0 / 24 |
| `mmpCadence` | `planFiled`, `anniversaryDayOfCropYear`, `annualUpdateDue`, `annualUpdateOverdue`, `unpaidDueYears`, `overdueYears`, `overduePenaltyCents`, `penalizedUnpaidYears` |
| `turnDue` | windrow ids derived from the `manure:turn_due:*` alerts |

All five required orientation facts are therefore exposed by one call, and the
facility read is state-derived: `daysToFull` and the fill ratio are recomputed from
the live herd-pool delta (`manureReconciliation().fillKg`, falling back to
`dailyManureKg`), not published constants.

MMP cadence is real: registering a 13,000 kg pit makes `get_mmp_status` report
`animalUnitCapacity: 920` (520 AU from the pit via `manureStorageAnimalUnits` plus the
400 AU opening swine facility), `effectiveAnimalUnits: 920`, `mmpRequired: true`,
and `annualUpdateCadence` from `mmpCadenceStatus` (`pIndexUpdateDue`, `soilTestDue`,
`soilSamplesRequired: 4`, `anniversaryMonthDue`, `recordRetentionYears: 5`). The
`manage_manure status` `mmpCadence` block is the storage-side `mmpCadenceView`, which
stays empty until a plan is filed (`planFiled: false`).

Compost turn state is exposed through `turnDue` (windrow ids from `manureAlerts`)
and the windrow list (`feedstockKg`, `turnCount`, `temperatureC`, `cured`).

## What is broken or missing for an AI agent

**F-03 — status echoes alert ids only.** `case 'status'` in
`src/farmbench/tools/registry/manure-storage.ts` builds
`alerts: alerts.map((alert) => alert.id)`. After the store reached 95% capacity the
status read returned:

```json
"alerts": ["manure:full:MF-ORIENT", "manure:unsafe_freeboard:MF-ORIENT"]
```

while the same engine call (`manureAlerts`) carries
`"Manure storage MF-ORIENT is near capacity"` / severity / `enablingTool`, and
`get_observation` publishes the full alert objects. A text-only agent that reads only
`manage_manure status` cannot tell what the ids mean.

**F-10 — not in the tool catalog docs.** `manage_manure`
(`src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries`) is
documented in `lat.md/environmental-systems.md` but is not listed in
`lat.md/tool-catalog.md`, `lat.md/tool-domains.md` or `lat.md/tool-plumbing.md`
(the latter documents only `manureToolEntries`: `apply_manure`, `issue_dnr_variance`,
`activate_pollution_rider`, `sell_bulk_lot`).

**No winter-window readout in status.** `manage_manure status` exposes no weather or
winter-ban state. The application tools return the rule in
`apply_manure.applicationRules.winterSpread` only after the fact, so an agent must
discover the Dec 21–Apr 1 window the hard way (or from `lat.md`).

## How to fix

- `manure-storage.ts` status handler: replace `alerts.map((alert) => alert.id)` with
  `alerts.map((alert) => ({ id: alert.id, message: alert.message, severity: alert.severity, enablingTool: alert.enablingTool }))`.
  Keep the ids for backwards compatibility or add a sibling `alertObjects` field.
- Add `manage_manure` (and its seven actions) to `lat.md/tool-catalog.md` under Field
  and animals and to `lat.md/tool-plumbing.md#Land and manure`.
- Add a `winterWindow` / `weatherGate` block to `manage_manure status` derived from
  `MANURE_WINTER_RULES` and `weatherForField(...)` so the agent sees the gate before
  applying.

## Evidence

- `runtime-probed`: `probes/probe-orientation-status.seed1.ts` →
  `probes/probe-orientation-status.seed1.out` (status before/after registration,
  near-full alert ids vs `manureAlerts` messages vs `get_observation` alerts).
- `source-verified`: `manureAlerts`, `daysToFull`, `manureStorageToolEntries`,
  `manureStorageAnimalUnits`, `mmpCadenceStatus`.
