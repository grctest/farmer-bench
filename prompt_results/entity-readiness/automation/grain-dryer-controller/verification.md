# Verification — grain dryer controller

Source-first verification on 2026-12-28. No runtime probe was executed; no
`bun test`, full check chain, or live model provider was used.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | every claim in this report |
| committed-artifact | none (prior report overwritten) |
| runtime-probed | none |
| historical | prior report finding reference only |

## Fixed evidence profile

- seed `farmbench`; default ruleset; canonical opening farm (`buildStartingState`
  default: 40-acre `F-001`, 10,000,000¢ cash); horizon 365 days (year 0).

## Symbol anchors checked

| Anchor | File present | Definition present | Exported | Live callers (src) |
|---|---|---|---|---|
| `automation-profiles.ts#AUTOMATION_ASSET_KINDS` | yes | yes | yes | yes (profiles, state) |
| `automation-profiles.ts#AUTOMATION_ASSET_PROFILES` | yes | yes | yes | yes (tools, effects) |
| `automation-profiles.ts#AUTOMATION_POWER_KW` | yes | yes | yes | yes (power-system) |
| `automation-profiles.ts#automationRepairCostCents` | yes | yes | yes | yes (assets, observation) |
| `automation-assets.ts#MAX_AUTOMATION_ASSETS` | yes | yes | yes | yes (buy, invariants) |
| `automation-assets.ts#scaleFor` | yes | yes | yes | yes (`scaleForAsset`) |
| `automation-assets.ts#scaleForAsset` | yes | yes | yes | yes (`buy_automation` handler) |
| `automation-assets.ts#buyAutomationAsset` | yes | yes | yes | yes (`buy_automation` handler) |
| `automation-assets.ts#useAutomationAsset` | yes | yes | yes | yes (`executeAutomationAsset`) |
| `automation-assets.ts#serviceAutomationAsset` | yes | yes | yes | yes (`service_automation`) |
| `automation-assets.ts#automationLoadKw` | yes | yes | yes | yes (status, observation) |
| `automation-assets.ts#automationLoadWithinBackup` | yes | yes | yes | yes (Night, status) |
| `automation-assets.ts#assetForRule` | yes | yes | yes | yes (Night, bound ids) |
| `automation-assets.ts#sellAutomationAsset` | yes | yes | yes | yes (`sell_automation`) |
| `automation-assets.ts#AUTOMATION_SERVICE_DUE_CONDITION_PCT` | yes | yes | yes | yes (status, alerts) |
| `automation-assets.ts#automationServiceObservation` | yes | yes | yes | yes (status tool, observation) |
| `automation-assets.ts#automationAssetConditionAlerts` | yes | yes | yes | yes (status tool, observation) |
| `automation.ts#runNightAutomations` | yes | yes | yes | yes (scheduler) |
| `automation-effects.ts#applyAutomationEffect` | yes | yes | yes | yes (`executeAutomationAsset`) |
| `automation-effects.ts#AUTO_DRYER_TARGET_MOISTURE_PCT` | yes | yes | yes | yes (effect default) |
| `drying.ts#MAX_DRYER_BUSHELS_PER_CALL` | yes | yes | yes | yes (effect, manual) |
| `drying.ts#planDryerBatch` | yes | yes | yes | yes (effect, manual) |
| `drying.ts#dryerBatchFuelGallons` | yes | yes | yes | yes (effect, estimate) |
| `drying.ts#MAX_DRYING_AIR_TEMP_C` | yes | yes | yes | yes (storage, infra, observe) |
| `power-system.ts#powerAvailable` | yes | yes | yes | yes (Night, status, scoring) |
| `power-system.ts#generatorUsable` | yes | yes | yes | yes (power seam) |
| `power-system.ts#advancePowerNight` | yes | yes | yes | yes (Night loop) |
| `power-system.ts#lowGeneratorReserveAlert` | yes | yes | yes | yes (status, observation) |
| `drying.ts#setDryingAirTempC` | yes | yes | yes | yes (`manage_storage` set_drying_temp) |
| `state/invariants-extra.ts#assertLeverageState` | yes | yes | yes | yes (invariant hub) |
| `tick.ts#runTick` | yes | yes | yes | yes |
| `observe.ts#buildObservation` | yes | yes | yes | yes |
| `ledger.ts#postLedgerEntry` | yes | yes | yes | yes |
| `state/invariants.ts#assertStateInvariants` | yes | yes | yes | yes |

Note: the prompt's anchor
`src/farmbench/tools/registry/operations.ts#buyAutomationAsset` is an **import**
in that file (`import { buyAutomationAsset } from '../../engine/automation-assets.ts'`),
not a local definition. The definition and export live in
`automation-assets.ts#buyAutomationAsset`. This is the prior report's F-01 and
is expected wiring, not a defect.

## `lat.md` references checked

`tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `tool-domains.md`,
`scheduler.md`, `land-water.md`, `weather.md`, `community-welfare.md`,
`enterprise-economics.md`, `scoring.md`, `finance-night.md`,
`environmental-systems.md` — all present and resolved.

## Tool-surface check (source)

- `set_automation`, `buy_automation`, `sell_automation`, `service_automation`,
  `report_grid_outage`, `get_power_status`, `get_automation_status` each have
  exactly one registration in `src/farmbench/tools/registry/operations.ts` (no
  duplicate name, no placeholder).
- Phases: `set_automation`/`buy_automation`/`sell_automation`/`service_automation`
  `M/A/E`; `get_automation_status`/`get_power_status`/`report_grid_outage` `*`.
  Domains: all seven are registered under `operations`; `get_storage_status`
  (the downstream reading) is `observe`.
- `get_automation_status`, `get_power_status`, `report_grid_outage`,
  `manage_storage` are admitted for every state (no `prerequisite`/`available`
  predicate); `buy_automation` is admitted in every interactive phase.

## Prompts and prior report

The prior report in this folder was replaced. Its only finding (F-01) was a
mis-cited anchor, addressed above; `prior/` and `probes/` were not present and
were left untouched.

## Summary

- Findings: 1 High, 0 Medium, 6 Low (GDC-F1..GDC-F7; GDC-F4 is one Low across
  two tools).
- Stages: 10 fully source-verified; stage 05 partially (High fuel defect); stage
  12 partially (profitability not demonstrated).
- Runtime behavior not re-probed.

## Implementation verification (2026-12-31)

All commands were run in `/workspace/farmer-bench`. Only the narrowest relevant
checks were run.

### Exact commands and results

| Command | Result |
|---|---|
| `bun /tmp/probe-gdc-f1.ts` (before fix) | 7,000 bu / 20 % corn, 500 bu/h dryer: Night fuel 140,434c vs manual 500 gal / 242,777c — confirmed double-scaling |
| `bun /tmp/probe-gdc-f1.ts` (after fix) | Night fuel 218,410c for the accepted 4,500 bu at 5 points (450 gal) — matches manual authority |
| `bun test tests/unit/engine/grain-dryer-controller-readiness.test.ts` | 13 pass, 0 fail |
| `bun test tests/unit/engine/enh-dryer-night.test.ts tests/unit/engine/enh-slice-27b.test.ts` | 12 pass, 1 fail (pre-existing unrelated drainage test `F78 NEW-01`) |
| `bun test tests/unit/entity-readiness/equipment-grain-dryer.test.ts` | 21 pass, 3 fail (pre-existing unrelated: DRYER-006 heat-damage cases, DRYER-011 source-string path after a crop-completion split) |
| `bun test tests/unit/automation-fixes-rules.test.ts` | 7 pass, 1 fail (pre-existing unrelated F8: cash=0 state breaks ledger invariant) |
| `bun test tests/unit/enabling-tool-integrity.test.ts` | 15 pass, 0 fail |
| `bunx biome check <9 touched files>` | 0 errors, 4 pre-existing warnings |
| `bunx tsc -p tsconfig.gdc-check.json` (scoped to touched files) | timed out at 240 s (whole-project type load) — environment-limited |
| `bun test tests/unit/tools/reference-drift.test.ts` | fails at import on unrelated missing export `farmTradeableSubjectIds` in `info-common.ts` (pre-existing tree issue) |

### Evidence per finding

- **GDC-F1** — readiness test `GDC-F1 ...` (3 cases): overflow 7,000 bu lot
  matches `dry_batch` accepted-bushel fuel; 1,000 bu no-overflow lot matches;
  already-dry lot posts no fuel; probe before/after recorded above.
- **GDC-F2** — readiness test `GDC-F2 ...`: 40-acre refusal names
  `create_lease`; 120-acre purchase returns `OK`.
- **GDC-F3** — readiness test `GDC-F3 ...`: `noticeEnablingTool('AUTOMATION_NO_CASH')`
  returns `borrow_operating_line`; a cash-poor Night note carries it.
- **GDC-F4** — readiness test `GDC-F4 ...`: provider schema exposes `asset_id`;
  `set_automation` binds via both `asset_id` and `assetId`; unknown id returns
  public `NOT_FOUND` (internal `UNKNOWN_ID`).
- **GDC-F5** — readiness test `GDC-F5 ...`: both map entries return
  `manage_storage`; `manage_storage action=repair_dryer` restores an
  out-of-service dryer for 15,000c and refuses repeat/cash-short cases.
- **GDC-F6** — readiness test `GDC-F6 ...`: `get_automation_status` publishes
  `lastNight`; `AUTOMATION_RULE_ADVISORY` notice carries `buy_automation` and
  the map resolves `set_automation` (already satisfied, no change).
- **GDC-F7** — resolved as intentional design; source evidence recorded in
  `findings-and-fixes.md`.

`lat.md` was not modified, so `lat check` was not run.
