# Findings and fixes

Re-derived on 2026-12-29 from current `src/` and `lat.md/`. Evidence class:
**source-verified** for every finding below (no runtime probe, no `bun test`).

Severity scale used: Critical (core-loop blocker / state corruption / harness crash
/ money mint), High (advertised capability dead / materially misleading / exploitable
/ major compliance gap), Medium (partial mechanic / hidden state / material agent
friction), Low (localized schema/document/helper drift).

| Id | Severity | Area | Finding | Fix location |
|---|---|---|---|---|
| F-01 | Medium | Power | Backup power stays usable after the transfer switch is sold | `automation-assets.ts#sellAutomationAsset`, `power-system.ts#generatorUsable` |
| F-02 | Medium | Carry-over | Stale/resume cancels never book the priced sunk cost | `scheduler/carry-over.ts#autoResumeDecision` |
| F-03 | Low | Schema | `schemaWithExtraArgs` leaks the global fallback union into provider schemas | `tools/registry/schema-extras.ts#schemaWithExtraArgs` |
| F-04 | Low | Schema | `get_work_order_resume` legacy args unreachable | `tools/registry/scheduler.ts` / `registry.ts#readToolArgKeys` |
| F-05 | Low | Power | `refuel_generator` tank cap ignores infrastructure generator fuel | `tools/registry/infrastructure.ts#refuel_generator` |
| F-06 | Low | Automation | `irrigation_timer` accepted with no `fieldId` | `tools/registry/operations.ts#set_automation` |
| F-07 | Low | Invariants | Automation asset ids omitted from uniqueness sweep | `engine/state/invariants.ts#UNIQUE_ID_COLLECTIONS` |
| F-08 | Low | Anchors | Four prompt anchors are module-private | `housing.ts`, `scoring.ts` |

---

## F-01 — Medium — switchless backup after selling the transfer switch

**Where**: `src/farmbench/engine/automation-assets.ts#sellAutomationAsset`
(line 602; the rebuilt power record at lines ~663–670 sets
`autoTransfer: transferKw + infraKw > 0`) and
`src/farmbench/engine/power-system.ts#generatorUsable` (line 165; `if (assets ===
undefined) return true;`).

**What happens**: buying `generator_auto_transfer` sets `power.autoTransfer = true`.
When that asset is sold while an infrastructure `generator` remains, the rebuilt
power record keeps `autoTransfer: true` and the infra kW/fuel. The automation seam
loses its last entry (or the asset list is deleted), so `generatorUsable` hits the
`assets === undefined` return and treats the infra generator as an automatic-transfer
backup — backup power continues without a `generator_auto_transfer` asset. This is
the prompt's still-open M-39-1; the polarity note is that the *cheapest* infra-only
registration correctly sets `grantAutoTransfer: false`, so the leak is specifically
the post-sale path (and any restored state with `autoTransfer: true` and no switch).

**Fix**:
- `sellAutomationAsset`: set `autoTransfer` to `transferKw > 0` (a remaining
  `generator_auto_transfer` asset), never `infraKw > 0`.
- `generatorUsable`: when `power.autoTransfer` is true, require a live
  `generator_auto_transfer` asset in a present automation seam; if the seam is
  absent, return false unless an explicit persisted `autoTransferSource` says the
  generator itself provides transfer.
- Add an engine invariant: `power.autoTransfer === true` with no
  `generator_auto_transfer` asset and no `autoTransferSource` is invalid.

**Regression scenarios**:
- Positive: keep the switch — buy switch + infra generator, report a 3-night
  outage, assert `generatorUsable` true, `powerAvailable` true, fuel burns, and
  `get_power_status.installedSwitchConditionPct` is non-empty.
- Negative: after selling the switch with an infra generator present, assert
  `power.autoTransfer === false`, `generatorUsable` false, `powerAvailable` false
  during an outage, and the irrigation rule logs `power_unavailable`.

---

## F-02 — Medium — stale/closed-window cancels never price sunk cost

**Where**: `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`
(line 658) returns `sunkCostCents: 0` on both cancel branches (lines 682 and 717).
`applyResumeCancel` (line 770) posts `losses`/`cash` only for a positive cost, and
its callers (`scheduler.ts` lines 423/1404 and `scheduler/index.ts` line 2246) pass
the decision field through unchanged, so no cancel ever posts.

**What happens**: a paused order that ages past the 21-day cap (or whose agronomic
window closes) is cancelled with a `WEATHER_WINDOW_CLOSED` notice, but the
pre-paid seed/fertilizer basis is not charged to `losses`. The scheduler comment
"cancellations book their sunk cost" is currently false.

**Fix**:
- Persist the pre-paid input basis on the work order when dispatch charges it
  (e.g. `WorkOrderState.sunkCostCents`) or derive it from the ledger posting keyed
  by the order id.
- Return that value from both cancel branches of `autoResumeDecision`.
- Keep `applyResumeCancel` as the single balanced-posting path (it already is).

**Regression scenarios**:
- Positive: create a planted order with a priced seed charge, pause it, advance
  past `AUTO_CANCEL_PAUSED_DAYS`, and assert the order is cancelled and a
  `losses`/`cash` posting equals the persisted basis exactly once.
- Negative: a paused order with no pre-paid basis still cancels with
  `sunkCostCents: 0` and no ledger posting (no negative zero-cost entries); a
  window-closed cancel of an order that never bought inputs also posts nothing.

---

## F-03 — Low — global fallback union leaks into exported provider schemas

**Where**: `src/farmbench/tools/registry/schema-extras.ts#schemaWithExtraArgs`
(line 17) builds properties from `fallbackArgKeysFor(name)` (which unions
`TOOL_ARG_KEYS_BY_NAME`, `COMMON_TOOL_ARG_KEYS`, and other tables) without
applying `readToolArgKeys`/`mutationToolArgKeys`. Observed via
`exportToolSchemas()`: `get_power_status` exports ~230 properties,
`report_grid_outage` and `sell_automation` ~300 each, contradicting
`lat.md/tool-catalog.md` ("the global fallback union no longer reaches the
provider").

**What happens**: the provider sees hundreds of irrelevant properties (e.g.
`acres`, `birdCount`, `yieldScore`) on a power read, increasing token cost and
mis-signalling accepted arguments.

**Fix**: give `schemaWithExtraArgs` an explicit key list (or run the result through
the same narrowing used by `fallbackInputSchema`), so `get_power_status` exports
`action` + `generatedKwh`, `report_grid_outage` exports `days`/`cause`/`extend`,
and `sell_automation` exports `assetId`.

**Regression scenarios**:
- Positive: `exportToolSchemas()` for `get_power_status` has only the documented
  read keys plus `generatedKwh`, and `report_grid_outage` only
  `days`/`cause`/`extend` (within the common allowlist).
- Negative: a tool-specific extra arg (e.g. `generatedKwh`) is still present after
  narrowing, and an unrelated global key (`proteinLotId`) is rejected by
  `additionalProperties: false` / `unsupportedArgs`.

---

## F-04 — Low — legacy `pausedKind`/`windowOpen` documented but unreachable

**Where**: `src/farmbench/tools/registry/scheduler.ts` `get_work_order_resume`
(line 1181) description; `src/farmbench/tools/registry.ts#readToolArgKeys`
(line 352) narrows read tools and drops `pausedKind` and `windowOpen` from the
exported schema; `validateToolArgs` uses the alias-expanded schema with
`additionalProperties: false`.

**What happens**: `get_work_order_resume` advertises "legacy pausedKind/windowOpen
input stays supported", but those keys are absent from `inputSchema` and
`validationInputSchema`, so an agent sending them gets a `VALIDATION_ERROR` before
the handler's legacy branch runs.

**Fix**: add `pausedKind` and `windowOpen` to the read allowlist for this tool (or a
per-tool extra-args schema), or remove the legacy claim from the description.

**Regression scenarios**:
- Positive: `get_work_order_resume {pausedKind:'operator', windowOpen:true}`
  returns `{allowed:false}` without a validation error.
- Negative: an undeclared random field (e.g. `yieldScore`) is still rejected.

---

## F-05 — Low — refuel tank cap ignores infrastructure generator fuel

**Where**: `src/farmbench/tools/registry/infrastructure.ts` `refuel_generator`
(line 788) sets `capacityL =
AUTOMATION_ASSET_PROFILES.generator_auto_transfer.fuelReserveL ?? 100` (200 L),
while `register_infrastructure_asset` (line 240) calls `installGenerator(..., 100)`
adding a further 100 L to the same `power.generatorFuelL`.

**What happens**: a farm with both the switch and a registered infra generator can
hold 300 L. `refuel_generator` computes `space = max(0, 200 - 300) = 0` and returns
`TANK_FULL`, so the agent cannot top up the reserve it was allowed to install.

**Fix**: derive `capacityL` from the same sources that added fuel (switch count ×
200 + infrastructure generator count × 100) or clamp the installs to one pool. Return
the computed capacity and offending `generatorFuelL` in `TANK_FULL`.

**Regression scenarios**:
- Positive: install switch (200 L) + infra generator (100 L), burn 30 L in an
  outage, then `refuel_generator {litres:200}` tops up to the modelled capacity,
  not a spurious `TANK_FULL`.
- Negative: a single switch-only install at 200 L still returns `TANK_FULL` for
  `litres: 1` and does not overfill.

---

## F-06 — Low — `irrigation_timer` accepted with no field

**Where**: `src/farmbench/tools/registry/operations.ts#set_automation`
(line 466). Only `auto_feeder` has a required herd gate; `fieldId` is optional for
`irrigation_timer`. `automation.ts#runNightAutomations` (line 587) finds no field
and records `reason: 'field_missing'` without the advisory notice used by other
rules.

**What happens**: the agent gets `OK` for a rule that can never water anything,
then discovers it at Night from an execution note.

**Fix**: in `set_automation`, require a non-empty, existing `fieldId` for
`kind === 'irrigation_timer'` and return `VALIDATION_ERROR` with
`enablingTool: 'get_fields'`; mirror the rule in `assertAutomation`.

**Regression scenarios**:
- Positive: `set_automation {ruleType:'irrigation_timer', fieldId:'F-1'}` stores the
  rule and Night creates a `WO-AUTO-...` order.
- Negative: `set_automation {ruleType:'irrigation_timer'}` without `fieldId` is
  refused (`VALIDATION_ERROR`) and no rule is stored.

---

## F-07 — Low — automation asset ids outside the uniqueness sweep

**Where**: `src/farmbench/engine/state/invariants.ts` `UNIQUE_ID_COLLECTIONS`
(line 1451) covers parcels, machines, structures, inventory, herds, fields, work
orders and others, but not `extendedSystems.automationAssets.assets`.
`assertLeverageState` (`invariants-extra.ts`, line 393) validates kind/condition/
dates but not id uniqueness.

**Fix**: add `{ name: 'automation asset', ids: (state) =>
(state.extendedSystems?.automationAssets?.assets ?? []).map((a) => a.id) }` to
`UNIQUE_ID_COLLECTIONS` (and likewise `infrastructure asset` if not covered by
`assertInfrastructureState` alone).

**Regression scenarios**:
- Positive: a state with two automation assets with the same id fails
  `assertStateInvariants` with `duplicate automation asset IDs`.
- Negative: the normal two different ids pass and the `stateUniquenessChecks`
  coverage count increases by one.

---

## F-08 — Low — module-private prompt anchors

**Where**: `src/farmbench/tools/registry/housing.ts#invokeMoveHerd` (line 424),
`src/farmbench/engine/scoring.ts#automationCapitalCents` (line 376),
`src/farmbench/engine/scoring.ts#sensorCapitalCents` (line 389),
`src/farmbench/engine/scoring.ts#assembleNav` (line 992).

**What happens**: all four exist as real functions and are used by the live path,
but none is `export`ed. The prompt's `file#symbol` anchors resolve by text only;
a test or external consumer cannot import them directly.

**Fix**: either export the helpers (safe, additive) or update the prompt/doc anchor
to point at the exported callers (`computeNav`, `computeDetailedNav`).

**Regression scenarios**:
- Positive: importing `automationCapitalCents` from `scoring.ts` works and returns
  the same residual as the `computeNav` automation bucket.
- Negative: an attempt to import a genuinely absent symbol fails loudly (type
  check), with no silent alias.

---

## Positive and negative coverage requirement

Every finding above pairs one positive path (the intended continuity mechanic
works) with one negative path (the guard still fails closed). All scenarios are
source-expressible unit tests; none was executed in this audit.

## Resolved and re-verified in this pass

- The prompt's note that "the `get_power_status` installed-switch condition and
  purchase-install note are fixed and re-verified": verified in source —
  `get_power_status` returns `installedSwitchConditionPct` (array from
  `automationAssets.assets` kind `generator_auto_transfer`) and the note
  "the transfer switch is installed at purchase; the Night effect only reports
  standby, and fuel burns on a carried outage night".
- `GENERATOR_REGISTRATION_KW` / `GENERATOR_REGISTRATION_FUEL_L` and
  `sellAutomationAsset` / `EGG_CENTS_PER_DOZEN` exist and are exported
  (`power-system.ts` lines 118/119; `automation-assets.ts` line 602;
  `automation-effects.ts` line 75).

---

## Implementation status (2026-12-31)

All eight findings are implemented and verified with targeted unit tests. The
original audit evidence above is preserved as the pre-remediation snapshot.

| Id | Severity | Status | Changed files and symbols | Verification evidence | Intentional behaviour change |
|---|---|---|---|---|---|
| F-01 | Medium | Implemented and verified | `src/farmbench/engine/power-system.ts` (`PowerState.autoTransferSource`, `generatorUsable`, `installGenerator`); `src/farmbench/engine/automation-assets.ts` (`sellAutomationAsset`); `src/farmbench/engine/emergency-response.ts` (`applyPlaybookAssetEffect`); `src/farmbench/engine/state/invariants-extra.ts` (`assertLeverageState`) | `tests/unit/engine/agent-readiness-v6-resilient-power.test.ts` — "F-01: switch plus infrastructure generator carries an outage…" and "F-01: a seamless auto-transfer without an explicit source is not usable"; `tests/unit/metered-export-v6.test.ts` (10 pass); `tests/unit/engine/enh-power-continuity.test.ts` (9 pass) | A power seam with `autoTransfer: true` and no automation seam is no longer usable unless it records `autoTransferSource: 'installed_generator'`; the manual `start_generator` playbook records that source, and selling the last switch clears transfer and the source. |
| F-02 | Medium | Implemented and verified | `src/farmbench/engine/scheduler/carry-over.ts` (`prepaidInputBasisCents`, `resumeCancelSunkCostCents`, `autoResumeDecision`) | `tests/unit/engine/agent-readiness-v6-resilient-power.test.ts` — "F-02: a worked plant order books its retained seed basis on stale cancel" and "F-02: a zero-basis cancel still books the published fee…"; `tests/unit/engine/paused-order-carryover.test.ts` (22 pass) | Both cancel branches now book `max(RESUME_CANCELLATION_FEE_CENTS, retained seed basis)`; a partially worked plant order books the retained `seedExpenseCents`, while zero-progress orders still refund the seed settlement and book the published fee. |
| F-03 | Low | Implemented and verified | `src/farmbench/tools/registry/schema-extras.ts` (`schemaWithExtraArgs`) | `tests/unit/engine/agent-readiness-v6-resilient-power.test.ts` — "F-03: provider schemas expose only narrowed keys plus declared extras"; provider schemas for `get_power_status`, `report_grid_outage`, `sell_automation` now export 3–5 properties instead of ~494; `tests/unit/tools/registry-schemas.test.ts`, `tests/unit/tools/registry-strict-ajv.test.ts` pass | `schemaWithExtraArgs` builds from the handler's strict recorded argument surface plus declared extras instead of the global fallback union. |
| F-04 | Low | Implemented and verified | `src/farmbench/tools/registry.ts` (`PER_TOOL_READ_ARG_EXTRA_KEYS`, `readToolArgKeys`, `fallbackInputSchema` typed `pausedKind`/`windowOpen`) | `tests/unit/engine/agent-readiness-v6-resilient-power.test.ts` — "F-04: get_work_order_resume keeps legacy pausedKind/windowOpen reachable"; `tests/unit/tools/read-tool-arg-parity.test.ts` (2 pass) | `get_work_order_resume` now advertises and validates `pausedKind` (weather/operator) and `windowOpen`; the legacy branch returns `{ allowed: false }` without a validation error while unknown keys stay rejected. |
| F-05 | Low | Implemented and verified | `src/farmbench/tools/registry/infrastructure.ts` (`refuel_generator`) | `tests/unit/engine/agent-readiness-v6-resilient-power.test.ts` — "F-05: refuel_generator capacity includes the infrastructure generator reserve"; `tests/unit/tools/infrastructure-registration.test.ts` (8 pass) | Refuel capacity now derives from `generatorReserveCapacityL` (switch reserve + infrastructure generator reserve), so a switch plus registered generator fills to 300 L instead of failing below 200 L. |
| F-06 | Low | Implemented and verified | `src/farmbench/tools/registry/operations.ts` (`set_automation` `enablingTool: 'get_fields'`); `src/farmbench/engine/state/invariants-advanced-systems.ts` (`assertAutomation`) | `tests/unit/engine/agent-readiness-v6-resilient-power.test.ts` — "F-06: irrigation_timer without a field is rejected and never stored"; `tests/unit/engine/automation-rules.test.ts` (4 pass); `tests/unit/entity-readiness/automation-irrigation-controller.test.ts` (9 pass) | An `irrigation_timer` rule without `fieldId` is refused at `set_automation` with `enablingTool: get_fields` and is also rejected by the state invariant. |
| F-07 | Low | Implemented and verified | `src/farmbench/engine/state/invariants.ts` (`UNIQUE_ID_COLLECTIONS` adds `automation asset` and `infrastructure asset`) | `tests/unit/engine/agent-readiness-v6-resilient-power.test.ts` — "F-07: duplicate automation asset ids fail the uniqueness sweep"; `tests/unit/backlog-r27-agent2.test.ts` (2 pass) | Duplicate automation-asset ids now fail `assertStateInvariants` and appear in `stateUniquenessChecks` (coverage increases by two collections). |
| F-08 | Low | Implemented and verified | `src/farmbench/engine/scoring.ts` (exports `automationCapitalCents`, `sensorCapitalCents`, `assembleNav`); `src/farmbench/tools/registry/housing.ts` (exports `invokeMoveHerd`) | `tests/unit/engine/agent-readiness-v6-resilient-power.test.ts` — "F-08: prompt-cited helpers are exported" | Additive exports only; no runtime behaviour change. |

### Commands run

- `timeout 180 bun test tests/unit/engine/agent-readiness-v6-resilient-power.test.ts` — 10 pass, 0 fail
- `timeout 180 bun test tests/unit/metered-export-v6.test.ts` — 10 pass, 0 fail
- `timeout 180 bun test tests/unit/engine/enh-power-continuity.test.ts` — 9 pass, 0 fail
- `timeout 180 bun test tests/unit/engine/paused-order-carryover.test.ts` — 22 pass, 0 fail
- `timeout 180 bun test tests/unit/engine/automation-rules.test.ts` — 4 pass, 0 fail
- `timeout 180 bun test tests/unit/entity-readiness/automation-irrigation-controller.test.ts` — 9 pass, 1 pre-existing fail (`IC-12` worn-out asset disposal refusal, outside this report)
- `timeout 180 bun test tests/unit/tools/infrastructure-registration.test.ts` — 8 pass, 0 fail
- `timeout 180 bun test tests/unit/tools/read-tool-arg-parity.test.ts` — 2 pass, 0 fail
- `timeout 180 bun test tests/unit/tools/registry-schemas.test.ts` — 2 pass, 0 fail
- `timeout 180 bun test tests/unit/tools/registry-strict-ajv.test.ts` — 3 pass, 0 fail
- `timeout 180 bun test tests/unit/backlog-r27-agent2.test.ts` — 2 pass, 0 fail
- `timeout 180 bunx biome check <touched files>` — 0 errors, warnings only (pre-existing `noShadow` / `noNonNullAssertion` / `noUselessTernary`)

### Pre-existing failures observed outside this report's changes

- `tests/unit/engine/generator-auto-transfer-readiness.test.ts` — 3 failures caused by
  parallel changes (switch wear rate moved from 1 to the profile rate, and the
  `auto_feeder` asset invariant now requires `linkedId`); neither is part of this
  report's findings.
- `tests/unit/tools/schema-handler-parity.test.ts` — `spray_field.windMs` and the
  global vocabulary list failures are from parallel work on other reports.
- `tests/unit/entity-readiness/automation-irrigation-controller.test.ts` — `IC-12`
  affects worn-out asset disposal, outside F-01..F-08.
