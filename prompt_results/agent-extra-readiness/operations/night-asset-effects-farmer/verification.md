# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree, with
fixed-seed `--seed 1` dispatcher probes.

## Evidence classes

- `source-verified` — symbol resolved in the cited file, live caller traced.
- `runtime-probed` — fixed-seed `--seed 1` dispatcher/engine probe under
  `probes/` with its `.out`.
- `test-verified` — existing unit suite run in this environment.
- `docs-verified` — cited `lat.md` heading exists.

## Source symbol anchors

| Anchor | Defined at | Exported | Live caller |
|---|---|---|---|
| `automation-effects.ts#applyAutomationEffect` | 999 | yes | `automation.ts:238` (`executeAutomationAsset`) |
| `automation-assets.ts#AUTOMATION_ASSET_PROFILES` | re-export 31–37; defined `automation-profiles.ts:58` | yes | `automation.ts`, `operations.ts`, `observe-views.ts` |
| `automation-assets.ts#useAutomationAsset` | 268 | yes | `automation.ts:260` |
| `automation-assets.ts#serviceAutomationAsset` | 549 | yes | `operations.ts:898` (`service_automation`) |
| `automation-assets.ts#buyAutomationAsset` | 152 | yes | `operations.ts:781` (`buy_automation`) |
| `automation-assets.ts#sellAutomationAsset` | 602 | yes | `operations.ts:849` (`sell_automation`) |
| `automation-assets.ts#chargeAutomationAnnualMaintenance` | 471 | yes | `automation.ts:577` |
| `automation-assets.ts#automationServiceObservation` | 725 | yes | `operations.ts:980`, `observe-views.ts:3867` |
| `automation-assets.ts#automationAssetConditionAlerts` | 844 | yes | `operations.ts:981`, `observe-views.ts:7643` |
| `automation-assets.ts#automationRuleAssets` | 812 | yes | `operations.ts:958` |
| `automation-assets.ts#AUTOMATION_ASSET_EFFECTS` | 786 | yes | `operations.ts:959` |
| `automation-assets.ts#AUTOMATION_EXCHANGE_CAPABILITIES` | 836 | yes | `operations.ts:960` |
| `automation-assets.ts#pausedAutomationAssetsForState` | 335 | yes | `observe-views.ts:3988` |
| `automation-assets.ts#installedSecurityCameras` | 354 | yes | `farm-security.ts:508`, `operations.ts:983` |
| `automation-assets.ts#automationLabourHoursForState` | 437 | yes | `automation.ts:277`, `operations.ts:979`, `scheduler/capacity.ts:551`, `observe-views.ts:3932` |
| `automation-assets.ts#assetForRule` | 381 | yes | `automation.ts` |
| `automation-assets.ts#boundAssetIdsForRules` | 414 | yes | `automation.ts:842`, `observe-views.ts:3868` |
| `automation-assets.ts#automationLoadWithinBackup` | 305 | yes | `automation.ts:595,656,725,798,854`, `automation-assets.ts:346` |
| `automation-assets.ts#automationBackupCoversLoad` | 314 | yes | `operations.ts` (`get_automation_status`) |
| `automation-profiles.ts#automationRepairCostCents` | 170 | yes | `automation-assets.ts:561,739` |
| `power-system.ts#powerAvailable` | 268 | yes | 30+ callers incl. `automation.ts`, `automation-assets.ts` |
| `power-system.ts#installGenerator` | 571 | yes | `automation-assets.ts:250` (buy generator) |
| `power-system.ts#reportGridOutage` | 281 | yes | `operations.ts:1013` (`report_grid_outage`) |
| `power-system.ts#advancePowerNight` | 427 | yes | `automation.ts:897` |
| `power-system.ts#generatorReserveHoursForState` | 288 | yes | `operations.ts`, `observe-views.ts` |
| `automation.ts#runNightAutomations` | 565 | yes | `scheduler/index.ts:2326` |

Zero-caller helpers named by the prompt or the three lat.md sections: **none**.

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/scheduler.md#Capital automation` | yes (line 90) |
| `lat.md/scheduler.md#Standing night automations` | yes (line 76) |
| `lat.md/land-water.md#Farm utilities` | yes (line 77) |
| `lat.md/land-water.md#Infrastructure inventory and power` | yes (line 93) |
| `lat.md/machinery-labor.md#Automation and energy entities` | yes (line 134) |

## Probe commands (all `--seed 1`)

```
bun probes/probe-02-buy-bind-night.seed1.ts    # gate, bind, Night 1 effect + wear
bun probes/probe-03-power-outage.seed1.ts      # outage blocks effect + wear, resume
bun probes/probe-04-wear-service.seed1.ts      # wear-out, service_automation, no double charge
bun probes/probe-05-generator-double-wear.seed1.ts  # transfer-switch double wear
bun probes/probe-06-observation.seed1.ts       # buildObservation power/automation view
bun probes/probe-07-multiday.seed1.ts          # 30-day walk: one effect + one wear per Night
bun probes/probe-08-year-boundary.seed1.ts     # day-365 -> year-1 boundary settlement
```

## Test state

`bun test tests/unit/engine/enh-power-continuity.test.ts
tests/unit/automation-fixes-effects.test.ts
tests/unit/engine/automation-maintenance.test.ts
tests/unit/engine/automation-rules.test.ts
tests/unit/engine/costed-automation.test.ts`

Result on 2026-12-29: **23 pass, 5 fail** (pre-existing, no source edited in
this pass):

- 4 in `costed-automation.test.ts` — the fixture calls
  `buyAutomationAsset(base, 'auto_feeder', undefined, ...)`, which the current
  code refuses because `auto_feeder` requires a non-empty `linkedId`
  (`automation-assets.ts:160–162`).
- 1 in `enh-power-continuity.test.ts` ("an outage pauses exactly the
  power-gated automation") — the test expects paused entries without
  `reason`, while `pausedAutomationAssetsForState` now returns
  `{assetId, kind, loadKw, reason: 'power_unavailable'}`.

These are stale test fixtures, not runtime failures of the product path; they
are recorded as F8 in `findings-and-fixes.md`.

## Limitations

- **No full 365-day live year.** Each engine phase costs ~2.2 s here, so a
  1,460-phase year is ~54 min. Evidence is a 30-day full walk (120 phases) plus
  a day-365 → year-1 boundary probe, both fixed-seed 1. Probes drive
  `endPhase` directly (the same tick the dispatcher `end_phase` calls) instead
  of one `invokeTool('end_phase')` per phase; setup (purchase, rule binding,
  observation) goes through `invokeTool`.
- `probes/probe-07-year.seed1.ts` is a superseded draft (it advanced 3 phases
  per loop instead of 4 and is not cited by any stage).
- Probes run against seed 1 only, as the prompt specifies.
- No live model provider was invoked.


---

## Post-implementation verification (2026-12-31)

Re-ran targeted checks after implementing F1–F8. No full-suite run.

### Targeted tests (all `bun test <file>`)

| Command | Result |
|---|---|
| `bun test tests/unit/engine/night-asset-effects-readiness.test.ts` | **6 pass, 0 fail** (new F2/F3/F4/F5/F7 regression tests) |
| `bun test tests/unit/engine/enh-power-continuity.test.ts` | **9 pass, 0 fail** (F1 regression + updated GAT-05) |
| `bun test tests/unit/engine/costed-automation.test.ts` | **5 pass, 0 fail** (F8 stale fixture now passes) |
| `bun test tests/unit/engine/automation-rules.test.ts` | **4 pass, 0 fail** |
| `bun test tests/unit/automation-fixes-effects.test.ts` | **4 pass, 0 fail** |
| `bun test tests/unit/engine/auto-feeder-readiness.test.ts` | **11 pass, 0 fail** |
| `bun test tests/unit/engine/auto-scraper-readiness.test.ts` | **7 pass, 0 fail** |
| `bun test tests/unit/automation-fixes-rules.test.ts` | 5 pass, 3 fail — unrelated fixture cap regression (dairy herd 80 > housing cap 40); not in this report's scope |

### Lint

`bunx biome check src/farmbench/engine/automation-profiles.ts src/farmbench/engine/automation-assets.ts src/farmbench/engine/automation.ts src/farmbench/engine/power-system.ts src/farmbench/engine/observe-views.ts src/farmbench/tools/registry/operations.ts src/farmbench/engine/state/invariants-extra.ts tests/unit/engine/enh-power-continuity.test.ts tests/unit/engine/night-asset-effects-readiness.test.ts`

Result: **0 errors**, 7 pre-existing warnings (e.g. noShadow in observe-views.ts).

### Type checking

- `bun run types` did not complete within a 180 s timeout on this machine
  (terminated by timeout — environment-limited).
- A 9-file scoped `tsc --noEmit` config also hit the 120 s timeout; not
  available as a pass signal here. Runtime `bun test` execution covered the
  changed code paths.

### lat check

`lat check` ran and reported **295 pre-existing repository errors** (unmatched
test `@lat` sections, over-long leading paragraphs, two broken links at
`lat.md/scheduler.md:53`). No new error references the edited
`scheduler.md` sections (lines 84/96) or the new profile fields.

### Post-fix probes (all `--seed 1`)

```
bun probes/probe-02-buy-bind-night.seed1.ts     -> probes/probe-02-buy-bind-night.seed1.after.out
bun probes/probe-03-power-outage.seed1.ts       -> probes/probe-03-power-outage.seed1.after.out
bun probes/probe-04-wear-service.seed1.ts       -> probes/probe-04-wear-service.seed1.after.out
bun probes/probe-05-generator-double-wear.seed1.ts -> probes/probe-05-generator-double-wear.seed1.after.out
bun probes/probe-06-observation.seed1.ts        -> probes/probe-06-observation.seed1.after.out
bun probes/probe-08-year-boundary.seed1.ts      -> probes/probe-08-year-boundary.seed1.after.out
bun probes/probe-09-multiday-current.seed1.ts   -> probes/probe-09-multiday-current.seed1.out (new, 5 days)
```

Observed post-fix results:

- `probe-02`: three assets 100 → 99.726027 after Night 1; `lastAutomationNight`
  now carries the three-row `wears` array.
- `probe-03`: outage Nights log two rule rows only (no duplicate
  `asset:<id>` rows), no wear; grid return resumes and applies one profile
  wear point.
- `probe-04`: the 2% fixture no longer reaches 0 under the published 100/365
  rate (recorded output shows the updated condition math); worn-out gating is
  covered by the F7 unit test with condition 0.
- `probe-05`: rule-bound generator switch wears once per carried outage Night
  (`100 → 99.726027 → 99.452055`); no double wear.
- `probe-06`: outage observation unchanged (paused asset and `powered: false`).
- `probe-08`: day-365 and year-1 boundary Nights each apply once and wear once;
  annual maintenance posts once per year with idempotent replay.
- `probe-09`: 5/5 working Nights, 5/5 single profile wear charges,
  `doubleWearNights: 0`, `noWearOnApplied: 0`.
