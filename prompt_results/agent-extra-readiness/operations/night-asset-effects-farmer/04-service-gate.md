# 04 — Service gate

**Question:** does `serviceAutomationAsset` keep an asset serviced and eligible
for its effect?

**Result:** **Works.** Condition is the eligibility gate (`conditionPct > 0`);
`serviceAutomationAsset` restores it to 100 for one pro-rated charge, refuses
when already full, and an asset at 0% stops executing until serviced.

## Contract

- `serviceAutomationAsset` (`src/farmbench/engine/automation-assets.ts:549`)
  finds the asset, refuses `UNKNOWN_ID` when absent, refuses `NO_REPAIR_NEEDED`
  when `conditionPct >= 100`, prices the repair with
  `automationRepairCostCents` (annual fee × missing condition share), refuses
  `INSUFFICIENT_FUNDS` when cash is short, posts one `equipment` debit /
  `cash` credit ledger entry, and sets `conditionPct: 100`.
- The tool `service_automation`
  (`src/farmbench/tools/registry/operations.ts:882`) maps `NO_REPAIR_NEEDED` to
  `PRECONDITION_FAILED` with `reason: 'NO_REPAIR_NEEDED'` and returns
  `conditionBefore`, `conditionAfter: 100`,
  `serviceDueThresholdPct` (10) and the annual fee.
- Eligibility for the effect: `assetsForRuleKind` (`automation-assets.ts:368`)
  filters `conditionPct > 0`; `assetForRule` (`automation-assets.ts:381`) is
  built on it, so a worn-out asset is not returned and the rule records
  `no_execution_seam` plus an `AUTOMATION_RULE_ADVISORY` notice naming
  `service_automation` (`automation.ts:775–793`).
- Service dues are published through
  `automationServiceObservation` (`automation-assets.ts:725`) with
  `serviceDue` (≤ 10), `wornOut`, `serviceCostCents`, `enablingTool` and an
  optimistic `serviceDueDay`, and through `automationAssetConditionAlerts`
  (`automation-assets.ts:844`) as `AUTOMATION_SERVICE_DUE` /
  `AUTOMATION_ASSET_WORN_OUT`.
- `serviceAutomationAsset` does not touch `lastMaintenanceYearIndex`: the
  annual fee is billing, service is a repair, so servicing does not double-charge
  the annual fee.
- There is no automatic standing-service rule: upkeep is the agent's call, as
  the design intends ("a worn-out asset stops executing until
  `serviceAutomationAsset` restores it").

## Observed (seed 1, condition fixture set to 2% so wear-out is reachable)

`probes/probe-04-wear-service.seed1.ts` + `.out`:

- Night 1 `conditionPct` 2 → 1, `applied: true` (one point, one charge).
- Night 2 1 → 0, `applied: true` (the effect runs on the Night the asset drops
  to 0).
- Night 3: `applied: false`, `reason: 'no_execution_seam'`, and the night's
  notices contain `AUTOMATION_RULE_ADVISORY`; condition stays 0.
- `get_automation_status` reports `serviceDueCount: 1`, `wornOutCount: 1`,
  `nextServiceCostCents: 180000`, and a
  `AUTOMATION_ASSET_WORN_OUT` condition alert whose message names
  `service_automation`.
- `service_automation` at 0% → `OK`, `costCents: 180000`,
  `conditionBefore: 0`, `conditionAfter: 100` — one charge; a second call at
  100% → `PRECONDITION_FAILED / NO_REPAIR_NEEDED` with no charge.
- Night 4 after service: `applied: true`, condition 100 → 99.
- `probes/probe-07-multiday.seed1.out`: a 30-day seed-1 walk with one feeder
  stays at exactly one wear point per working Night (condition 70 after 30
  Nights); the worn-out case is verified with the condition fixture in
  `probe-04`.

## Caveats

- "Serviced" is binary: any condition above 0 executes at full effect. The 10%
  `serviceDue` threshold is advisory only. That matches the published contract.
- The repair fee is `annualMaintenanceCents × (100 − condition)/100`, so
  servicing at 0% costs a full annual fee; repeated service is priced per
  missing point and cannot double-charge one call.

