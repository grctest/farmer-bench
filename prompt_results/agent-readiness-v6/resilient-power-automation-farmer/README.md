# The resilient-power and automation farmer — FarmBench agent-readiness audit

Audit of `prompts/scenario-prompts/39-resilient-power-automation-farmer.md` against
current source and the current `lat.md/` implementation map. Re-derived from the
current tree on 2026-12-29 and remediated/verified on 2026-12-31.

## Verdict (post-remediation, 2026-12-31)

**Fully functional (source-verified and unit-tested; full 365-day runtime not re-probed).**

| Result | Value |
|---|---|
| Overall verdict | Fully functional — all eight findings fixed at the root cause and covered by targeted regression tests |
| Technical support | Fully functional — every stage has a live registry entry, availability path, handler, engine seam and settled ledger/NAV path; F-01..F-08 are resolved |
| Economic result | Not established — source-derived arithmetic still shows the backup capital is large relative to avoided outage cost; no fixed-seed 365-day run or no-backup control was executed |

## Provenance of the intended run

- **Seed**: no seed was executed. A fixed-seed probe would have recorded one here;
  none was authorised or run, so no seed number is claimed.
- **Ruleset**: `realism_v1` — the only `RulesetId` published in
  `src/farmbench/engine/state/advanced-systems-state.ts` (line 18).
- **Opening scenario**: the canonical `createRun` opening farm
  (`src/farmbench/engine/scenario.ts`) — Story County catalog opening parcels and
  fields, opening cash `STARTING_CASH_CENTS`, and the catalog opening inventory.
  No alternate opening scenario is selected by the public run surface.
- **Horizon**: 365 crop-year days (`DAYS_PER_CROP_YEAR`), four phases per day
  (`PHASE_WINDOWS`).
- **Runtime behaviour**: the original audit was source-only; remediation added
  targeted unit tests and dispatcher probes (recorded in
  [verification.md](verification.md)). A full fixed-seed 365-day dispatcher run
  was not performed.

## Scope

One narrow strategy: an uptime engineer who buys generator backup, automatic
transfer, irrigation automation and standing Night rules, keeps generator fuel on
hand, survives grid outages, and preserves automation across scheduler carry-over.
Land expansion, livestock breeding, energy sales and post-death succession are out
of scope.

## Findings summary (post-remediation)

All findings from the 2026-12-29 audit are implemented and verified:

| Id | Severity | Area | Remediation status |
|---|---|---|---|
| F-01 | Medium | Power | Implemented and verified — selling the transfer switch clears `autoTransfer`/source; a seam without a switch or explicit source is not usable; state invariant enforces it |
| F-02 | Medium | Carry-over | Implemented and verified — both cancel branches book `max(published fee, retained seed basis)`; `applyResumeCancel` posts once |
| F-03 | Low | Schema | Implemented and verified — `schemaWithExtraArgs` uses the strict handler arg surface plus declared extras |
| F-04 | Low | Schema | Implemented and verified — `pausedKind`/`windowOpen` are exported and validated for `get_work_order_resume` |
| F-05 | Low | Power | Implemented and verified — `refuel_generator` capacity derives from `generatorReserveCapacityL` (switch + infrastructure reserves) |
| F-06 | Low | Automation | Implemented and verified — `set_automation` refuses an `irrigation_timer` without `fieldId` (`enablingTool: get_fields`) and the invariant mirrors it |
| F-07 | Low | Invariants | Implemented and verified — automation and infrastructure asset ids are in `UNIQUE_ID_COLLECTIONS` |
| F-08 | Low | Anchors | Implemented and verified — `invokeMoveHerd`, `automationCapitalCents`, `sensorCapitalCents`, `assembleNav` are exported |

See [findings-and-fixes.md](findings-and-fixes.md) for the full fix descriptions,
regression scenarios, and the per-finding implementation status.

### Pre-remediation findings snapshot (2026-12-29)

| Id | Severity | Area | Finding |
|---|---|---|---|
| F-01 | Medium | Power | Backup power stays usable after the `generator_auto_transfer` asset is sold: `sellAutomationAsset` leaves `autoTransfer: true`, and `generatorUsable` returns true when the automation asset seam is absent (the prompt's still-open M-39-1) |
| F-02 | Medium | Carry-over | Paused/stale-order cancellations never book a priced sunk cost: both `autoResumeDecision` cancel branches return `sunkCostCents: 0`, so `applyResumeCancel` posts nothing |
| F-03 | Low | Schema | `schemaWithExtraArgs` bypasses read/mutation narrowing: `get_power_status`, `report_grid_outage` and `sell_automation` export 230–300+ provider properties, contradicting `lat.md/tool-catalog.md` |
| F-04 | Low | Schema | `get_work_order_resume` description advertises legacy `pausedKind`/`windowOpen` input, but read-tool narrowing removes them from the exported schema and validation rejects them |
| F-05 | Low | Power | `refuel_generator` caps the tank at the automation profile's 200 L only, while a registered `generator` infrastructure asset adds another 100 L to the same seam, producing `TANK_FULL` above 200 L |
| F-06 | Low | Automation | `set_automation ruleType=irrigation_timer` accepts a rule with no `fieldId`; it is only rejected at Night (`field_missing`) with no advisory |
| F-07 | Low | Invariants | `automationAssets.assets` IDs are not in the canonical `UNIQUE_ID_COLLECTIONS` uniqueness sweep (infrastructure assets have their own check; automation assets do not) |
| F-08 | Low | Anchors | Four prompt-cited symbols are module-private (`invokeMoveHerd`, `automationCapitalCents`, `sensorCapitalCents`, `assembleNav`); they exist but are not exported, so the anchors resolve only as source text |

See [findings-and-fixes.md](findings-and-fixes.md) for the full fix descriptions
and positive/negative regression scenarios.

## Report contents

- [verification.md](verification.md) — evidence classes, anchor/symbol checks, schema inspection
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, fixes, regression scenarios
- [01-orientation.md](01-orientation.md) — orientation tools and what they disclose
- [02-power.md](02-power.md) — generator purchase, outage reporting, refuel and nightly burn
- [03-automation-rules.md](03-automation-rules.md) — irrigation timer, controller, activation and settlement
- [04-carry-over.md](04-carry-over.md) — carry-over, resume gates and standing-rule persistence
- [05-capital-and-nav.md](05-capital-and-nav.md) — automation/sensor capital, residuals and haircuts
- [06-failure-drills.md](06-failure-drills.md) — failed wells/pumps, barns, bins/silos and repair recovery
- [07-profit.md](07-profit.md) — capital/service/fuel reconciliation and the no-backup control

## Evidence classes used

- **source-verified** — read directly from current `src/` and `lat.md/` in this pass (all findings and stage traces).
- **committed-artifact** — none relied on.
- **runtime-probed** — targeted unit tests and dispatcher probes executed on 2026-12-31 (see [verification.md](verification.md)); no fixed-seed 365-day run.
- **historical** — the prompt's prior-audit notes and the previously committed report are used only to preserve context and are not treated as current proof.
