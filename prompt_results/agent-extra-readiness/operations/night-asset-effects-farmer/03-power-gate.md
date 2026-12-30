# 03 — Power gate

**Question:** does `powerAvailable` gate the Night effect for powered assets
only?

**Result:** **Works when the power seam is modelled.** During an outage with no
usable backup, the rule loop and the asset loop both refuse to execute and
charge no wear; restoring the grid resumes the next Night. On a fresh farm the
seam is absent and `powerAvailable` returns `true` by documented design.

## Contract

`powerAvailable` (`src/farmbench/engine/power-system.ts:268`):

1. `extendedSystems.power === undefined` → `true` (legacy/optional seam);
2. `power.gridUp === true` → `true`;
3. otherwise `generatorUsable(state)` **and**
   `power.generatorKw * generatorInfrastructureFactor(state) >=
   installedAutomationLoadKw(state)`.

- `generatorUsable` (`power-system.ts:165`) requires `autoTransfer`, positive
  capacity and fuel, a healthy infrastructure generator factor, and at least
  one healthy `generator_auto_transfer` asset (or a healthy registered
  infrastructure generator).
- `installedAutomationLoadKw` (`power-system.ts:194`) sums the profile `powerKw`
  of assets with `conditionPct > 0` — a worn-out asset is not counted as load.
- `reportGridOutage` (`power-system.ts:281`) creates `power` with
  `gridUp: false` when none exists, which is how the agent cuts power through
  the public `report_grid_outage` tool.
- `installGenerator` (`power-system.ts:571`) adds capacity, fuel and
  auto-transfer at purchase of `generator_auto_transfer`.

## Night gate

In `runNightAutomations` (`src/farmbench/engine/automation.ts:565`):

- Non-irrigation rule loop: `if (!powerAvailable(next) ||
  !automationLoadWithinBackup(next))` → `applied: false`,
  `reason: 'power_unavailable'`, one shared `POWER_UNAVAILABLE` notice with
  `enablingTool: 'refuel_generator'` (`automation.ts:798–824`).
- Asset loop (unbound via rule or second pass): the same gate at
  `automation.ts:854–876`.
- Irrigation controller tuning: gated at `automation.ts:595`; the work-order
  proposal is gated at `automation.ts:656` with
  `IRRIGATION_POWER_UNAVAILABLE`.
- No `useAutomationAsset` call is reached on a failed gate, so wear is not
  charged.

## Observed (seed 1)

`probes/probe-03-power-outage.seed1.ts` + `.out`:

- Night 1 (grid unmodelled): `auto_feeder` and `security_camera` applied;
  condition 100 → 99.
- `report_grid_outage {days: 2}` → `powerAvailable: false`,
  `get_power_status.available: false`, `get_automation_status.loadWithinBackup:
  false`.
- Nights 2–3: both rules and both assets report `power_unavailable`; feed stays
  1880 kg and condition stays 99 (no wear).
- Night 4 (grid restored): both apply again; condition 99 → 98 and feed drops.

`probes/probe-06-observation.seed1.out`: during the outage,
`infrastructure.power.pausedAutomation` =
`[{assetId:'AUTO-ASSET-1', kind:'auto_feeder', loadKw:3,
reason:'power_unavailable'}]` and `infrastructure.automation.assets[0].powered`
is `false`.

## Caveats

- **Unmodelled default.** A fresh farm has `power === undefined`; the agent
  cannot tell "grid is on" from "no power seam". See
  `findings-and-fixes.md` F3.
- **`automationLoadWithinBackup`** (`automation-assets.ts:305`) delegates to
  `powerAvailable`, so it is `true` whenever the grid is up even with
  `backupCapacityKw: 0`. The pure capacity question is answered separately by
  `automationBackupCoversLoad` (`automation-assets.ts:314`), which the Night
  pass does not call. The duplicated check is harmless because both ultimately
  read `powerAvailable`.
- **Generator asset double wear** when carrying an outage while rule-bound:
  see `findings-and-fixes.md` F1 and [07](07-negative-probe.md).

