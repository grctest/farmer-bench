# Findings and fixes

Re-derived from current source on 2026-12-28 for the
`generator_auto_transfer` entity. Every finding below is **source-verified**;
none is a runtime observation. Prior remediation claims were re-checked and
are not re-reported as open where they are resolved (see the last section).

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F-01 | Medium | Bound `security` rule causes double condition wear per carried outage night | Remove the duplicate wear path in `executeAutomationAsset` |
| F-02 | Medium | `POWER_UNAVAILABLE` notice always names `refuel_generator`, even for a worn switch / no generator / load shortfall | Derive the actual blocker and its enabling tool |
| F-03 | Low | Two-night reserve alert requires fuel < 2 L against a 200 L reserve (≈199 outage nights) | Calibrate the threshold to the installed reserve |
| F-04 | Low | Caller `linkedId` persisted on farm-wide kinds including `generator_auto_transfer` | Do not store `linkedId` when `linkedIdIgnored` |
| F-05 | Low | `sellAutomationAsset` credits only proceeds, stranding book value in `equipment` | Post the shortfall to `equipment_disposal_loss` |
| F-06 | Low | `get_power_status` top-level `enablingTool` is unconditionally `settle_power_export` | Derive the tool from the current power state |

---

## F-01 — Double transfer-switch condition wear on a carried outage night

**Severity:** Medium (state inconsistency; doubles service accrual and NAV loss
for rule-bound switches; does not block the loop).

**Where:**

- `src/farmbench/engine/automation.ts#executeAutomationAsset` (line 228):
  `carriedOutage` marks the `AUTOMATION_GENERATOR_READY` note as `didWork` when
  `state.extendedSystems?.power?.gridUp === false`, so `useAutomationAsset`
  decrements `conditionPct` by 1.
- `src/farmbench/engine/power-system.ts#advancePowerNight` (line 427) →
  `#wearGeneratorSwitch` (line 400): on the same Night, `carrying` is true and
  the switch is decremented by another 1.

**Why it matters:** a 3-night outage with the `security` rule bound reduces the
switch from 100% to 94% (2 per night) instead of 97% (1 per night). Service cost
is `automationRepairCostCents` = `160,000 × lostCondition / 100`, so the
service obligation doubles per outage night with no functional benefit.

**Fix:** keep `advancePowerNight` as the single wear authority for
`generator_auto_transfer` (it owns the outage/fuel state). In
`executeAutomationAsset`, remove
`(note.code === 'AUTOMATION_GENERATOR_READY' && carriedOutage)` from the
`didWork` expression (or explicitly return early from the wear step for
`generator_auto_transfer`). No other asset kind uses `wearGeneratorSwitch`.

**Regression scenarios:**

- *Positive:* state with a purchased `generator_auto_transfer` (condition 100,
  fuel 200), a bound `security` rule, grid down for 1 night → after
  `runNightAutomations`, condition must be **99** (not 98), fuel 199,
  `executions[0].applied` true.
- *Negative:* same state without the rule → condition 99; grid-up night with
  the rule bound → condition 100 (no wear); 20 carried nights → 80 (matches the
  existing GAT-05 fixture in `tests/unit/engine/enh-power-continuity.test.ts`).

---

## F-02 — `POWER_UNAVAILABLE` always names `refuel_generator`

**Severity:** Medium (Night recovery misdirection during an outage; the correct
condition alert is still available from status, so it is recoverable).

**Where:** `src/farmbench/engine/automation.ts#runNightAutomations`:

- rule branch around line 811: message says "Refuel the generator or
  buy_automation", `enablingTool: 'refuel_generator'`.
- asset branch around line 867: same.

**Why it matters:** the same branch fires when:

- the transfer switch is worn out (`conditionPct <= 0`), where the fix is
  `service_automation`;
- no generator exists at all (`generatorKw <= 0` or `autoTransfer` false), where
  the fix is `buy_automation`;
- generator capacity < installed load, where the fix is `buy_automation`;
- only fuel <= 0 is the real blocker, where `refuel_generator` is correct.

The `get_automation_status.conditionAlerts` and
`get_power_status.installedSwitchConditionPct` expose the truth, but the Night
notice is the first thing the agent sees.

**Fix:** add a shared helper in `src/farmbench/engine/power-system.ts`, e.g.
`powerUnavailableReason(state): { reason, enablingTool }`, deriving:

1. no generator / no auto-transfer → `buy_automation`;
2. fuel <= 0 → `refuel_generator`;
3. switch condition <= 0 (and no healthy infra generator) → `service_automation`;
4. `generatorKw * factor < installedAutomationLoadKw` → `buy_automation`;
5. fallback → `get_power_status`.

Use it for both `POWER_UNAVAILABLE` message and `enablingTool` in
`automation.ts`.

**Regression scenarios:**

- *Positive:* grid down, switch condition 0, fuel 200, a bound `auto_feeder`
  rule → notice `POWER_UNAVAILABLE` with `enablingTool: 'service_automation'`.
- *Negative:* grid down, switch 100, fuel 0 → `refuel_generator`; grid down, no
  generator asset → `buy_automation`; grid up → no notice.

---

## F-03 — Low-reserve alert effectively unreachable at the installed reserve

**Severity:** Low (calibration; the alert logic itself is correct and tested).

**Where:**

- `src/farmbench/engine/power-system.ts#GENERATOR_LOW_RESERVE_NIGHTS = 2`
  (line 115);
- `#generatorNightFuelLitres` (line 391): at 20 kW, burn = 1 L/night;
- `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES`
  `generator_auto_transfer.fuelReserveL = 200`;
- `refuel_generator` caps at 200 L (`infrastructure.ts` line 822).

**Why it matters:** the alert fires only when `fuel / litres < 2`, i.e. fuel
< 2 L. Starting from a 200 L install and 1 L/night burn, that takes 199 carried
outage nights. The seeded background roll (0.25/yr × 3 nights) and storm
outages (≤4 nights, 30-day cap) will not reach this in a normal 365-day run.
The alert remains reachable only by deliberate repeated 30-day outage reports.

**Fix:** scale the alert threshold from the installed reserve, e.g. derive
`reserveAlertNights = max(GENERATOR_LOW_RESERVE_NIGHTS, ceil(profile.fuelReserveL * 0.1))`
or a published fraction, and expose both the reserve capacity and threshold in
`get_power_status`. Alternatively reduce `fuelReserveL` to a value where two
nights is a meaningful fraction.

**Regression scenarios:**

- *Positive:* a purchased generator at 10% reserve (20 L) after a seeded outage
  → `lowGeneratorReserveAlert` returns `GENERATOR_LOW_RESERVE` with
  `enablingTool: 'refuel_generator'`.
- *Negative:* freshly purchased generator at 200 L → no alert; fully refuelled
  tank → no alert.

---

## F-04 — Caller `linkedId` is persisted on farm-wide kinds

**Severity:** Low (localized persistence/rule-binding drift).

**Where:** `src/farmbench/engine/automation-assets.ts#buyAutomationAsset`
(line 152): `linkedIdIgnored` correctly makes the existence check, duplicate
check, and scale filter ignore `linkedId`, but the created asset still includes
`...(linkedId === undefined ? {} : { linkedId })`.

**Why it matters:** `assetForRule(state, 'security', targetId, ...)` filters
candidates by `asset.linkedId === targetId` or `asset.linkedId === undefined`,
so a generator bought with an arbitrary `linkedId` can fail to bind a `security`
rule scoped to a different field/herd, leaving the rule advisory.

**Fix:** only attach `linkedId` when `!linkedIdIgnored`. The asset profile says
these three kinds are farm-wide.

**Regression scenarios:**

- *Positive:* `buy_automation` `{assetKind:'generator_auto_transfer', linkedId:'F-001'}`
  followed by a `security` rule with `fieldId: 'F-002'` → the rule still binds
  the generator at Night; the persisted asset has no `linkedId`.
- *Negative:* an `auto_feeder` with `linkedId: 'H-001'` still validates and
  persists its link, and an unknown herd link is still rejected.

---

## F-05 — Resale leaves un-recovered book value in `equipment`

**Severity:** Low (localized ledger drift; NAV uses the asset array so scoring
is unaffected).

**Where:** `src/farmbench/engine/automation-assets.ts#sellAutomationAsset`
(line 602): posts `cash` debit / `equipment` credit for
`proceedsCents = round(capitalCents * condition/100)` and removes the asset.

**Why it matters:** purchase debits `equipment` by the full `capitalCents`; at
any condition below 100 the difference stays in the `equipment` account even
though the asset is gone. The chart of accounts already has
`equipment_disposal_loss`, and machinery sales use it
(`tools/registry/machinery.ts` line 1683).

**Fix:** mirror the machinery sale posting: credit `equipment` for
`profile.capitalCents`, debit `cash` for proceeds, and debit
`equipment_disposal_loss` for `capitalCents - proceedsCents` when positive.

**Regression scenarios:**

- *Positive:* buy at 100%, sell at 50% → cash +1,400,000; `equipment` account
  returns to its pre-purchase balance; `equipment_disposal_loss` +1,400,000.
- *Negative:* sell at 100% → no disposal-loss leg; condition 0 → still refused
  with `PRECONDITION_FAILED`.

---

## F-06 — `get_power_status` top-level `enablingTool` is always `settle_power_export`

**Severity:** Low (localized schema/UX drift; nested fields are correct).

**Where:** `src/farmbench/tools/registry/operations.ts` line 1045
(`get_power_status` handler): the returned `enablingTool` is hard-coded to
`'settle_power_export'`.

**Why it matters:** during an outage or low reserve the agent's next action is
`refuel_generator`, `service_automation` or `buy_automation`. The nested
`lowReserveAlert.enablingTool` is correct, but a consumer that reads the
top-level field is pointed at export settlement.

**Fix:** derive the top-level tool: low reserve → `refuel_generator`; grid down
and unavailable → the F-02 recovery tool; otherwise `settle_power_export`.

**Regression scenarios:**

- *Positive:* grid-down state with fuel 0 → `get_power_status` reports
  `enablingTool: 'refuel_generator'`; worn switch → `service_automation`.
- *Negative:* grid-up state with metered export → `settle_power_export`.

---

## Previously noted items re-checked and resolved

- Liquidated switch condition **does** decay now (`useAutomationAsset` called
  from `automation.ts`, and `advancePowerNight` wears the switch on carried
  outages). There is still the double-wear defect F-01.
- Condition/service alerts and reserve alerts carry `service_automation` /
  `refuel_generator`, and
  `automationServiceObservation`, `automationAssetConditionAlerts`,
  `lowGeneratorReserveAlert` have live production callers.
- Registration power/fuel constants
  (`GENERATOR_REGISTRATION_KW`, `GENERATOR_REGISTRATION_FUEL_L`) are exported
  from `power-system.ts` and consumed by `tools/registry/infrastructure.ts`.
- `useAutomationAsset` and `sellAutomationAsset` are live.
- `AUTOMATION_ASSET_KINDS`, `AUTOMATION_ASSET_PROFILES` and
  `AUTOMATION_POWER_KW` live in `automation-profiles.ts` and are re-exported by
  `automation-assets.ts`.

## Evidence note

All fixes above are code proposals; none was applied (the audit is
read-only for `src/`, tests, catalogs, config and `lat.md/`). Every regression
scenario is proposed unit-test work, not an executed run.
