# Stage 2 — Power

Verdict: **Fully functional (source-verified; remediated and unit-tested 2026-12-31; full 365-day runtime not re-probed)**

The generator purchase, outage reporting, nightly burn, ledger posting and reserve
alert are all live. Two gate gaps remain: a sold transfer switch leaves free
auto-transfer capability (F-01), and the refuel capacity ignores the extra fuel an
infrastructure generator adds to the same seam (F-05).

## Evidence matrix

| Tool / action | Exact schema | Registry / domain / phase | Availability predicate | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| `buy_automation` `assetKind=generator_auto_transfer` | Generated schema (canonical keys): `action`, `assetKind`, `assetId`, `kind`, `linkedId`, `daysLate`, `monthsLate`, `offFarmHours`, ... (validated against the `operations` migration schema); handler reads `assetKind`/`kind` and `linkedId` | `operations.ts` (order 76) / `operations` / `M/A/E` | `isAgentAdmitted`; no prerequisite | `operations.ts` invoke (line ~772) → `buyAutomationAsset` (`automation-assets.ts`, line 152) | `AUTOMATION_ASSET_PROFILES.generator_auto_transfer` (line 141) gives `generationKw: 20`, `fuelReserveL: 200`, `capitalCents: 2_800_000`, `minScale: 0`; cash gate; duplicate kind refused (`ALREADY_INSTALLED` → `PRECONDITION_FAILED`); `installGenerator(..., 20, 200)` grants auto-transfer | `runNightAutomations` (Night) drives the asset's `security`/standby rule; `advancePowerNight` burns fuel | `extendedSystems.power` + `automationAssets.assets`; `assertLeverageState` validates `outageDaysRemaining` 0..30, `generatorKw >= 0`, `generatorFuelL >= 0`; power-availability parity checked when enabled | `get_automation_status` `backupCapacityKw`/`backupCoversLoad`; `get_power_status`; enabling tool `get_automation_status` on refusal | Debit `equipment` 2,800,000c / credit `cash`; holding NAV automation bucket +2,800,000c, net 0; forced 0.6 haircut | source-verified |
| `report_grid_outage` | Hand-written via `schemaWithExtraArgs`: `days: integer 1..30`, `cause: string`, `extend: boolean` (+ global fallback union — F-03) | `operations.ts` (order 79) / `operations` / `*` | `isAgentAdmitted`; no prerequisite | `operations.ts` invoke (line ~1013) → `reportGridOutage` (`power-system.ts`, line 281) | `MAX_OUTAGE_DAYS = 30`; non-safe-integer/<1/>30 → `VALIDATION_ERROR`; overlapping report → `ALREADY_OUT` → `PRECONDITION_FAILED`; `extend` keeps the prior cause and the larger remaining count; writes `gridUp:false`, `outageDaysRemaining`, cause, receipt counters | `advancePowerNight` (line 427) runs in `runNightAutomations` each Night | `power` invariants bound `outageDaysRemaining` 0..30; `availabilityFactor` derived and parity-checked when the bucket is enabled | `report_grid_outage` returns `powerAvailable`; `observe-alerts.ts` publishes `power:outage` and `power_outage_end`; `get_power_status` | No ledger posting at report time | source-verified |
| `refuel_generator` `{ litres }` | Hand-written: `litres: number` (+ `dry_run`); no other accepted key (`props=litres,dry_run`) | `infrastructure.ts` (order 59.99) / `machinery` / `M/A/E` | `isAgentAdmitted`; no prerequisite | `infrastructure.ts` invoke (line ~797) | Requires `power !== undefined && generatorKw > 0`; draws yard diesel first, buys the shortfall; caps fill at capacity (`TANK_FULL`); `INSUFFICIENT_FUNDS` on cash shortfall | Consumed by `advancePowerNight` at the same seam | `power.generatorFuelL` raised; diesel lot quantity drawn down; ledger balanced | `get_power_status.lowReserveAlert`; `generator_refuel` deadline in `observe-alerts`; exhaustion notice `OUTAGE_FUEL_EXHAUSTED` | Yard stock: debit `fuel_expense` / credit `inventory`; shortfall: debit `fuel_expense` / credit `cash`; `finance.cashCents` recomputed from ledger | source-verified |
| `get_power_status` | see 01-orientation | `operations.ts` (order 80) / `operations` / `*` | same | read | none | n/a | n/a | `available`, `autoTransfer`, `installedSwitchConditionPct[]`, `lowReserveAlert`, `outageHazard`, `lastNightExecutions` | n/a | source-verified |
| `advancePowerNight` (Night engine) | not a public tool | called from `runNightAutomations` | — | — | `carrying = !gridUp && generatorUsable(state)`; `generatorNightFuelLitres` = `max(1, ceil(min(max(1, round(kw*0.05*100)/100), fuel)))`; posts `utilities` debit / `cash` credit for `fuelDeliveryCostCents(litres)`; decrements remaining; on zero flips `gridUp` and records `lastOutage`; wears each live transfer switch 1 point per carried night | `scheduler/index.ts#createSchedulerSystem` calls `runNightAutomations` at Night (line ~2326) | `power`, `notices`, `ledger`; switch condition stays 0..100 | `OUTAGE_FUEL_EXHAUSTED` notice with `enablingTool: refuel_generator`; `availabilityFactor` when opt-in bucket enabled | `utilities`/`cash` posting per carried night (30 nights at 20 kW = 30 L = 4,050c) | source-verified |
| `powerAvailable` / `generatorUsable` / `installedAutomationLoadKw` | not public tools | `power-system.ts` lines 268 / 165 / 194 | — | — | `powerAvailable` = `true` if no seam or grid up; else `generatorUsable && generatorKw * generatorInfrastructureFactor >= installedAutomationLoadKw` | consumed by automation rules and every `powerAvailable` gate | power seam invariants | `get_automation_status.loadWithinBackup` | n/a | source-verified |

## Full trace (generator purchase → outage → burn → refuel)

1. **Exposed** — `buy_automation` has one registry entry with a generated schema
   admitting `assetKind`/`kind`/`linkedId`; `report_grid_outage` declares
   `days`/`cause`/`extend` with `days` minimum 1 maximum 30; `refuel_generator`
   declares `litres`. `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` and
   `fallbackArgKeysFor` include the handler keys; `validateToolArgs` normalises
   snake/camel aliases through `normalizeToolArgKeys` and the `TOOL_ARG_ALIASES`
   table.
2. **Reachable** — none of the three is gated by a domain prerequisite or opening
   state; `generator_auto_transfer` has `minScale: 0`, so the scale gate is always
   met and only the 2,800,000c cash gate applies. `refuel_generator` is reachable
   whenever a generator seam exists; `get_power_status` discloses the enabling
   tool `refuel_generator`.
3. **Executed** — `buyAutomationAsset` posts the capital entry, allocates a unique
   `AUTO-ASSET-<sequence>` id from `nextSequenceAfter` (persisted high-water in
   `programsState.funds.automation_asset_seq`), appends the asset, and calls
   `installGenerator` to set `autoTransfer: true`, `generatorKw += 20`,
   `generatorFuelL += 200`. `reportGridOutage` validates the bound and writes the
   outage count. `refuel_generator` prefers yard stock and buys only the shortfall.
4. **Effective** — `powerAvailable` uses `generatorKw * generatorInfrastructureFactor`
   against `installedAutomationLoadKw` (sum of `AUTOMATION_POWER_KW` for serviced
   assets: 3 kW auto_feeder, 2 kW irrigation controller, etc.). A 20 kW generator
   covers all single-asset loads; a failed generator asset derates
   `generatorInfrastructureFactor` to 0.
5. **Observable and recoverable** — `get_power_status` publishes the switch condition
   array, low-reserve alert, and the `installedSwitchConditionPct`; `observe-alerts`
   emits a `power_outage_end` deadline and a `generator_refuel` deadline naming
   `refuel_generator`; an exhausted generator emits `OUTAGE_FUEL_EXHAUSTED` naming
   `refuel_generator`.
6. **Settled and durable** — nightly fuel cost is a balanced `utilities`/`cash`
   ledger entry recomputed into `finance.cashCents`; `advancePowerNight` runs once
   per Night tick after rule evaluation so the reported remaining nights are all
   off-grid; the state invariants (`assertLeverageState`) bound the power seam at the
   next tick.
7. **Repeatable and economical** — `report_grid_outage` accepts repeated outages
   after recovery; capacity is not additive for duplicate switches (second
   `generator_auto_transfer` refused `ALREADY_INSTALLED`); refuel can repeat until
   `TANK_FULL`. Economics are covered in 07-profit.

## Gate assessment

| Gate | Result | Notes |
|---|---|---|
| Exposed | Pass | `report_grid_outage` and `get_power_status` export the global fallback union (F-03, Low) |
| Reachable | Pass | No prerequisite; minScale 0; cash gate disclosed |
| Executed | Pass | Real handlers mutate `extendedSystems.power`; duplicate purchase refused |
| Effective | **Fail (partial)** | F-01: auto-transfer capability survives the sale of the switch (see below); otherwise load coverage uses real profile kW |
| Observable / recoverable | Pass | reserve alert, exhaustion notice, refuel deadline, enabling tools |
| Settled / durable | Pass | balanced fuel ledger, invariants, once-per-Night burn |
| Repeatable / economical | Partially | refuel cap defect (F-05); economics not probed |

## Findings

### F-01 (Medium, still open from the prompt's notes — M-39-1)

`src/farmbench/engine/power-system.ts#generatorUsable` (line 165) returns `true`
whenever `power.autoTransfer` is true and the `automationAssets` seam is absent:

```ts
const assets = state.extendedSystems?.automationAssets?.assets;
if (assets === undefined) return true;
```

`src/farmbench/engine/automation-assets.ts#sellAutomationAsset` (line 602) clears the
power record only for the sold transfer switch and explicitly rebuilds it with
`autoTransfer: transferKw + infraKw > 0` (lines ~663–670). Selling the transfer
switch therefore leaves `autoTransfer: true` and `generatorKw`/`generatorFuelL`
from any remaining infrastructure generator. The farm then has backup power with no
`generator_auto_transfer` asset, and `powerAvailable` returns true.

Note the polarity correction: the infra-only registration path correctly sets
`grantAutoTransfer: false` (tested in
`tests/unit/tools/infrastructure-registration.test.ts`), so the cheapest
infrastructure-only path does *not* get auto transfer. The live leak is the
post-sale path where the switch capability is retained.

**Fix**: in `sellAutomationAsset`, set `autoTransfer` to whether a healthy
`generator_auto_transfer` asset remains (not `infraKw > 0`). In `generatorUsable`,
require a usable transfer-switch asset when `autoTransfer` is true and an
automation-asset seam exists; if the seam is absent, treat `autoTransfer` as false
unless the power seam carries an explicit `autoTransferSource` marker.

### F-05 (Low)

`refuel_generator` (`src/farmbench/tools/registry/infrastructure.ts`, line 788)
derives `capacityL` from
`AUTOMATION_ASSET_PROFILES.generator_auto_transfer.fuelReserveL` (200 L). A
registered infrastructure `generator` adds `GENERATOR_REGISTRATION_FUEL_L` (100 L)
through `installGenerator` (`infrastructure.ts`, line 240), so a farm with both can
hold 300 L. `space = max(0, 200 - 300) = 0` → `TANK_FULL` even after burning some
fuel. The refuel cap and the install capacity disagree.

**Fix**: compute `capacityL` from the same authorities that added fuel
(`generator_auto_transfer` count × 200 + infrastructure generator count × 100) or
clamp the install so the total never exceeds the modelled tank.

### F-03 (Low, cross-stage)

`get_power_status`, `report_grid_outage` and `sell_automation` use
`schemaWithExtraArgs`, which merges `fallbackArgKeysFor` + `COMMON_TOOL_ARG_KEYS`;
the exported provider schemas contain 200–300+ properties. See
[findings-and-fixes.md](findings-and-fixes.md).

## Post-remediation status (2026-12-31)

F-01 and F-05 are implemented and verified:

- `sellAutomationAsset` clears `autoTransfer` and the transfer source when no
  `generator_auto_transfer` asset remains; `generatorUsable` requires a live
  switch or an explicit `autoTransferSource: 'installed_generator'`; the state
  invariant rejects a seamless `autoTransfer: true`.
- `refuel_generator` derives its tank cap from `generatorReserveCapacityL`, so
  switch plus infrastructure generator fills to 300 L.

The original finding text above is preserved as the pre-remediation snapshot.
