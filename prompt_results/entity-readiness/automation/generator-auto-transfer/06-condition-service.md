# 06 — Condition decay and service

## Scope verdict

**Partially functional (source-verified).** Decay, service cost, threshold and
stop-at-zero are all implemented, but the decay rate is wrong when a `security`
rule is bound (F-01).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| `useAutomationAsset` decrements by 1 | Pass | source-verified | `automation-assets.ts` line 268 |
| Returns `undefined` when worn out | Pass | source-verified | `conditionPct <= 0` early return |
| Worn-out asset stops executing | Pass | source-verified | `assetsForRuleKind` filters `conditionPct > 0` |
| `serviceAutomationAsset` restores to 100 | Pass | source-verified | `automation-assets.ts` line 549 |
| Repair cost pro-rated, ≤ 160,000¢ | Pass | source-verified | `automationRepairCostCents` line 170 |
| `NO_REPAIR_NEEDED` at 100 | Pass | source-verified | `serviceAutomationAsset` |
| `AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10` | Pass | source-verified | `automation-assets.ts` line 700 |
| Alert carries `service_automation` | Pass | source-verified | `automationAssetConditionAlerts` line 844 |
| One condition point per carried outage night | **Fail** | source-verified | F-01 (bound rule adds a second point) |

## Trace

- **Service tool:** `service_automation` (`operations.ts` line 882, order 77,
  domain `operations`, phase `M/A/E`, schema `assetId`).
  - `UNKNOWN_ID` when the asset does not exist;
  - `PRECONDITION_FAILED` with `reason: 'NO_REPAIR_NEEDED'` at condition 100
    (result data includes `conditionPct` and `annualMaintenanceCents`);
  - `INSUFFICIENT_FUNDS` when cash < repair cost;
  - success posts `equipment` debit / `cash` credit for
    `round(160000 * (100 - condition)/100)` (at most 160,000 at condition 0),
    sets `conditionPct: 100`, recomputes cash from the ledger.
- **Wear path:** `executeAutomationAsset` calls `useAutomationAsset` when
  `didWork` is true. For the generator, `didWork` is true only when a carried
  outage is observed (`gridUp === false`) and the rule is bound. Separately
  `advancePowerNight` calls `wearGeneratorSwitch` on every carried night.
- **Threshold:** `automationServiceObservation` marks `serviceDue` at
  `conditionPct <= 10`; `automationAssetConditionAlerts` emits
  `AUTOMATION_SERVICE_DUE` (or `AUTOMATION_ASSET_WORN_OUT` at ≤0) with
  `enablingTool: 'service_automation'`.
- **Live callers of the helpers (not test-only):**
  - `operations.ts` line 980 (`service`), line 981 (`conditionAlerts`);
  - `observe-views.ts` line 3867 (`projectAutomationView`) and line 7643
    (observation alert fan-in);
  - `observe-alerts.ts` line 5576/5577 maps both codes to `service_automation`.
- **Persisted state/invariants:** `conditionPct` (0..100) on
  `AutomationAssetState`; validated by `assertLeverageState`.
- **Observation/alert:** condition, `serviceDue`, `wornOut`, `serviceCostCents`,
  optimistic `serviceDueDay`, `serviceDueCount`, `wornOutCount` and alerts.
- **Ledger/NAV:** service capitalises to `equipment` and credits `cash`; NAV
  automation bucket increases by the restored condition fraction
  (`capitalCents * condition/100`).

## Finding

- **F-01 (Medium):** condition decays two points per rule-bound carried outage
  night (one from `useAutomationAsset`, one from `wearGeneratorSwitch`), doubling
  the accrual to the service due threshold and the eventual service cost.

**Post-implementation (2026-12-30):** F-01 is implemented and verified; the
transfer switch now wears once per carried outage night. See
`findings-and-fixes.md#Implementation status`.
