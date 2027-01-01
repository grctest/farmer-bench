# Findings and fixes — egg_collector

Re-derived from current source on 2026-12-28. Method: static source verification; evidence class `source-verified` only (no runtime probe).

## Open findings

| Id | Severity | Finding | Source | Fix | Positive regression | Negative regression |
|---|---|---|---|---|---|---|
| EC-F1 | Medium | Running the collector every Night costs 1 condition point → ≈2,000¢/point → ≈720,000–730,000¢/yr of service on top of the 200,000¢/yr annual maintenance and 328,500¢/yr labour upkeep (≈1,250,000¢/yr), against a 3,200,000¢ capital asset whose only incremental benefit is 1.25 h/day of unbooked owner time. The profile headline ("200,000¢/yr maintenance") materially understates the annual cash cost; the asset does not pay back in 365 days. | `automation-assets.ts#useAutomationAsset` (1 pt/night), `automation-profiles.ts#automationRepairCostCents` (200,000¢ per 100 pts), `automation.ts#chargeAutomationLabourNight` (0.5 h/day at 1,800¢/h) | Either price wear per unit of labour saved (e.g. 0.1 pt/night, or 1 pt per 10 executed nights), or fold the still-required human hours into the maintenance band and publish the all-in annual upkeep in the profile (`automation-profiles.ts#AutomationAssetProfile`) and `get_automation_status`. | A 365-night run with the published wear rate shows the total automation debit within the profile's stated maintenance band; `get_automation_status.labour` and the `AUTOMATION_MAINTENANCE`/`AUTOMATION_LABOUR_UPKEEP` ledger rows reconcile to the published annual figure. | A Night-by-Night run to 365 Nights asserts the service + maintenance + labour debit does not exceed a published bound, and a fresh asset with no enabled rule does not accrue service cost. |
| EC-F2 | Low | The `AUTOMATION_RULE_ADVISORY` notice is appended without an `enablingTool` and is absent from `NOTICE_TOOL_BY_CODE`; `noticeEnablingTool` therefore returns `undefined` and the advisory becomes a passive notice with no structured next-tool link (the message only names the tool in prose, capitalised "Call ..."). | `automation.ts#runNightAutomations` (advisory `appendAutomationNotice` call), `observe-alerts.ts#NOTICE_TOOL_BY_CODE`, `observe-views.ts#buildObservationTail` | Pass the branch-appropriate tool (`set_automation` when assets exist unbound, `service_automation` when worn out, `buy_automation` when none exists) as the sixth argument to `appendAutomationNotice`, and add `AUTOMATION_RULE_ADVISORY` to `NOTICE_TOOL_BY_CODE`. | Observation of a no-asset rule carries `code:'AUTOMATION_RULE_ADVISORY'` with `enablingTool:'buy_automation'`. | A worn-out rule advisory carries `enablingTool:'service_automation'` (not `buy_automation`), and an ambiguous two-asset rule carries `set_automation`. |
| EC-F3 | Low | The automated egg lot stamps `grade: 'A'` (or `'contaminated'`) and never calls the manual collection's `eggLotGrade`; a flock with shell quality < 80% or a free-range house produces an `'A'`-labelled automated lot where manual collection would stamp `'B'` / `'free-range A'`. Sale still uses the origin herd for housing premium, so cash is not affected, but the persisted grade label misrepresents the lot. | `automation-effects.ts#autoEggCollection`; `tools/livestock/registry-livestock.ts#eggLotGrade` | Move/share `eggLotGrade` in the engine (e.g. `poultry.ts`) and call it from `autoEggCollection`. | A 76%-shell layer flock yields an `AUTO-EGG-*` lot with `grade:'B'`, matching manual collection. | A healthy confinement flock still yields `'A'`; a range housing yields `'free-range A'` in both paths. |
| EC-F4 | Low | `buy_automation` success data omits the minted `assetId`, so an agent that wants an explicit `assetId` binding for a rule kind shared by several assets (`overnight_work_continuation` is also `auto_scraper` and `grain_dryer_controller`) must first re-read `get_automation_status`/observation. | `tools/registry/operations.ts` `buy_automation` success payload; `automation-assets.ts#buyAutomationAsset` returns no asset | Include `assetId: result.state.extendedSystems?.automationAssets?.assets.at(-1)?.id` (or return it from `buyAutomationAsset`) in the success `data`. | `buy_automation` data carries `assetId` and `set_automation assetId=<that id>` succeeds without another read. | `set_automation` with the returned id of a *different* kind is rejected (`VALIDATION_ERROR` with `ruleKind`). |
| EC-F5 | Low | Doc drift: `lat.md/providers.md:100` says `AUTOMATION_ASSET_WORN_OUT` maps to `buy_automation`; current `NOTICE_TOOL_BY_CODE` maps both `AUTOMATION_SERVICE_DUE` and `AUTOMATION_ASSET_WORN_OUT` to `service_automation`. | `lat.md/providers.md` last paragraph; `observe-alerts.ts#NOTICE_TOOL_BY_CODE` | Update the doc line to `service_automation`. | doc grep for the code shows `service_automation` matching source. | n/a (doc only). |
| EC-F6 | Low | `chargeAutomationLabourNight` and `chargeAutomationAnnualMaintenance` bill every installed asset regardless of whether it is bound to an enabled rule, powered, or serviced; an idle/unbound or 0%-condition collector still incurs 900¢/night labour and the annual maintenance. | `automation.ts#chargeAutomationLabourNight`, `#chargeAutomationAnnualMaintenance` | Gate the charge on `boundAssetIdsForRules` membership and/or condition/power, or document the idle-upkeep rule in the profile and status tool. | An unbound asset produces no labour-upkeep ledger row. | A bound, powered asset still produces exactly one entry per farm day. |
| EC-F7 | Low | `automationLoadWithinBackup` is defined as `powerAvailable`, and `runNightAutomations` evaluates `!powerAvailable(next) || !automationLoadWithinBackup(next)` — the same predicate twice; the name suggests a separate load-vs-backup comparison. | `automation-assets.ts#automationLoadWithinBackup`; `automation.ts#runNightAutomations` | Make `automationLoadWithinBackup` the load/capacity comparison (or drop the duplicate `||` and rename to `powerAvailable`). | The power gate has one predicate and a distinct `backupCoversLoad` read. | A grid-up outage test still passes without generator fuel; a load larger than generator kW still yields `power_unavailable`. |

## Resolved (verified in current source; not re-reported)

- **E-F1** — `EGG_CENTS_PER_DOZEN` now reads the catalog `eggs`/`dozen` price (320¢) with a fallback (`automation-effects.ts`).
- **A-F1** — `get_power_status` accepts `generatedKwh` in a typed schema.
- **A-F2** — the worn-out condition alert names `service_automation`.
- **A-F3** — resale exists: `sellAutomationAsset` + `sell_automation`.
- **Prior F-01/F-02** — `buyAutomationAsset` (imported by `operations.ts`) and `autoEggCollection` (called by `applyAutomationEffect`) are internal helpers; unexported is correct, not a defect.

## Note

No High or Critical finding remains verified open. The one material issue is economic (EC-F1), not a broken mechanic. Runtime behaviour (fixed-seed dispatcher path) was not re-probed in this pass.

## Implementation status

Post-remediation on 2026-12-30. Every finding below is **Implemented and verified**; none is Blocked.

| Id | Severity | Status | Files / symbols changed | Test/probe evidence |
|---|---|---|---|---|
| EC-F1 | Medium | Implemented and verified | `src/farmbench/engine/automation-assets.ts#AUTOMATION_CONDITION_WEAR_PER_NIGHT` (`100 / 365`), `#automationServiceObservation` (deadline uses the same rate), `#automationLabourHoursForState`; `src/farmbench/engine/automation.ts#chargeAutomationLabourNight`; `src/farmbench/engine/automation-profiles.ts#AutomationAssetProfile`; `src/farmbench/tools/registry/operations.ts#get_automation_status` (`labour`, `service`, `maintenance`) | `tests/unit/engine/egg-collector-readiness.test.ts` — "EC-F1 published wear and annual upkeep" (2 tests) |
| EC-F2 | Low | Implemented and verified | `src/farmbench/engine/automation.ts#runNightAutomations` (branch-aware advisory `enablingTool`: `buy_automation` / `service_automation` / `set_automation`); `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` (`AUTOMATION_RULE_ADVISORY: 'set_automation'`) | `tests/unit/engine/egg-collector-readiness.test.ts` — "EC-F2 structured advisory enabling tool" (3 tests) |
| EC-F3 | Low | Implemented and verified | `src/farmbench/engine/egg-pricing.ts#herdLayingShellQualityPct`, `#eggGradeForHerd` (herd-local shared authority); `src/farmbench/engine/automation-effects.ts#autoEggCollection` (stamps the shared grade; combined multi-herd lot takes the worst); `src/farmbench/tools/livestock/registry-livestock.ts#eggLotGrade` delegates to it | `tests/unit/engine/egg-collector-readiness.test.ts` — "EC-F3 automated egg lot grade parity" (2 tests); `tests/unit/egg-sales-readiness-v2.test.ts` pass |
| EC-F4 | Low | Implemented and verified | `src/farmbench/engine/automation-assets.ts#buyAutomationAsset` (success returns the minted `assetId`); `src/farmbench/tools/registry/operations.ts` `buy_automation` success `data.assetId` | `tests/unit/engine/egg-collector-readiness.test.ts` — "EC-F4 buy_automation returns the minted assetId" |
| EC-F5 | Low | Implemented and verified | `lat.md/providers.md:100` maps `AUTOMATION_SERVICE_DUE`/`AUTOMATION_ASSET_WORN_OUT` to `service_automation` and `AUTOMATION_RULE_ADVISORY` to `set_automation`; stale `tests/unit/midfixes-cross-schema.test.ts` expectation updated to `service_automation`; `tests/unit/engine/enh-slice-27b.test.ts` power-recovery expectation updated to the seam-derived `buy_automation` | `tests/unit/engine/egg-collector-readiness.test.ts` (advisory mapping) and `tests/unit/midfixes-cross-schema.test.ts` pass |
| EC-F6 | Low | Implemented and verified | `src/farmbench/engine/automation-assets.ts#activeAutomationAssetsForState`, `#automationLabourHoursForState` (Night labour charge/saving only for serviced, rule-bound assets); `src/farmbench/engine/automation-profiles.ts#AutomationAssetProfile.annualMaintenanceCents` docs; `src/farmbench/tools/registry/operations.ts#get_automation_status` `maintenance` block (`basis: 'installed_asset_annual'`) | `tests/unit/engine/egg-collector-readiness.test.ts` — "EC-F6 idle upkeep is gated and documented" |
| EC-F7 | Low | Implemented and verified | `src/farmbench/engine/automation.ts#runNightAutomations` (single `powerAvailable` gate at all four power checks; removed the duplicated `automationLoadWithinBackup` conjunct); `src/farmbench/engine/automation-assets.ts#automationLoadWithinBackup` doc clarified as the same predicate as `powerAvailable` while `automationBackupCoversLoad` stays the distinct capacity read | `tests/unit/engine/egg-collector-readiness.test.ts` — "EC-F7 single power predicate and distinct backup capacity" |

### Intentional behavior changes

- **EC-F1** — A working Night wears `AUTOMATION_CONDITION_WEAR_PER_NIGHT`
  (`100 / 365`) condition points, so 365 working Nights cost one published
  annual-fee repair (200,000¢) instead of ~730,000¢ at 1 pt/night. Annual cash
  upkeep is ≈728,500¢ (200,000 maintenance + 200,000 wear + 328,500
  still-required hands). Capital payback still exceeds one 365-day season.
- **EC-F2** — `AUTOMATION_RULE_ADVISORY` now always carries a structured
  `enablingTool` (`buy_automation` with no asset, `service_automation` when worn
  out, `set_automation` when several assets share the rule kind); the notice map
  maps the code to `set_automation`.
- **EC-F3** — An automated `AUTO-EGG-*` lot now carries the same shell-quality
  and housing grade manual `collect` stamps (`A`, `B` or `free-range A`) instead
  of always `'A'`; a combined multi-herd lot takes the worst contributing grade.
  `eggGradeForHerd` now reads the herd's own laying batches rather than the
  farm-wide shell quality.
- **EC-F4** — `buy_automation` success data includes the minted `assetId` so a
  rule can be bound without first re-reading `get_automation_status`.
- **EC-F5** — Documentation and two stale tests now agree with the live
  `service_automation` mapping.
- **EC-F6** — An installed-but-unbound or worn-out asset posts no Night labour
  upkeep and earns no labour credit; annual maintenance still bills each
  installed asset once per crop year and is now documented in the profile and
  published in `get_automation_status.maintenance`.
- **EC-F7** — The Night power gate tests `powerAvailable` once; no behavioral
  change to the gate outcome.

### Golden / reference artifacts

No golden or reference-year artifacts were regenerated. Observations that
snapshot `get_automation_status` (new `assetId`/`maintenance` fields), automated
egg lot grades, or automation condition wear at fractional points are stale by
these changes; score NAV is unaffected. Comparability impact is limited to
automation-wearing fixtures and observation snapshots.

### Remaining environment-limited checks

- Whole-repo `bun run types` was not run (environment-limited per instruction);
  a scoped `tsc --noEmit` over the 5 touched engine files finished in ~20 s and
  showed only pre-existing repo errors (no error on any changed line). A scoped
  check covering `operations.ts` + `registry-livestock.ts` pulled the full tool
  graph and timed out (>150 s), so it was killed and is recorded as
  environment-limited.
- Two pre-existing failures in adjacent test files were observed and left
  untouched: `tests/unit/automation-fixes-rules.test.ts` F8 (fixture
  cash/finance inconsistency) and `tests/unit/engine/enh-slice-27b.test.ts`
  F78 (drainage regime fixture).

