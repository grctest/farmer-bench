# Findings and fixes

Re-derived on 2026-12-28 from the current tree for `prompts/scenario-prompts/104-metered-export-outage-lien-farmer.md`.
Run parameters: seed `mex104-lien-2026`, ruleset `realism_v1`, default opening, 365-day horizon. Evidence class `source-verified` only — no dispatcher probe was run.

## Resolved items (re-verified, not re-reported)

| Prompt note | Current state |
|---|---|
| MEX-01 — `generatorUsable` accepts a generator with no `generator_auto_transfer` asset | Resolved for a populated seam: `generatorUsable` returns `hasHealthyGeneratorAsset(state)` when no switch exists (`src/farmbench/engine/power-system.ts#generatorUsable`); `tests/unit/engine/enh-power-continuity.test.ts` pins it. The unpopulated-seam path (`assets === undefined`) is reachable only through the `sellAutomationAsset` edge recorded as MEX-06 below. |
| MEX-02 — the export meter accrues while the grid is down | Resolved: `creditPowerExportMeter` early-returns when `!power.gridUp` (`src/farmbench/engine/power-system.ts#creditPowerExportMeter`). The remaining outage accounting gap is MEX-05. |
| M104-01 — `reportGridOutage` cause normalisation | Resolved: known-cause set + `unclassified` fallback (`src/farmbench/engine/power-system.ts#reportGridOutage`). |
| M104-03 — pledge/release notices use `nextCreditSequence` | Resolved: both `NOTICE-PLEDGE-…` and `NOTICE-LIEN-RELEASE-…` use `nextCreditSequence` (`src/farmbench/tools/registry/finance-credit.ts`). |

## Findings

### MEX-03 — Medium — `powerExportLienBlock` no longer guards the documented `power_export` lien branch

- **Evidence**: `source-verified`; committed test contradiction (`tests/unit/final-finance-energy.test.ts`).
- **Where**: `src/farmbench/tools/registry/diversification.ts#powerExportLienBlock` only maps `arrays.extendedSystems.diversified.energySites`, with a comment saying the meter id is not a recorded collateral. `lat.md/enterprise-economics.md#Final energy settlement guards` still states the gate checks `lienSaleGuard` against `power_export` **and every converted energy-site id**.
- **Reachability**: `request_credit` accepts any non-blank `collateralId` and calls `recordPendingPledge` without a resolvability check (`src/farmbench/tools/registry/finance-credit.ts`); on disbursement `recordCollateralPledge` persists `collateral_pledge:power_export` with no value (`src/farmbench/engine/finance.ts`). A `collateral_pledge:power_export` state therefore exists and is not blocked at export. (It adds no borrowing headroom because `resolveCollateralValueCents` returns `null`.)
- **Impact**: documented compliance guarantee is dead; the committed regression test `tests/unit/final-finance-energy.test.ts` exits `OK` instead of `SALE_REQUIRES_LIEN_RELEASE` against this source.
- **Fix**:
  - `src/farmbench/tools/registry/diversification.ts#powerExportLienBlock`: check the meter id first (`lienSaleGuard(applications, 'power_export')`) before the site loop, so a legacy/manual meter pledge blocks both export tools; keep the site loop.
  - Or, if the meter is deliberately non-pledgeable: restrict `request_credit`'s `collateralId` to ids that resolve through `resolveCollateralValueCents` and update `lat.md/enterprise-economics.md#Final energy settlement guards` plus the test. Do not leave all three disagreeing.
- **Positive regression**: state with `programsState.applications = ['collateral_pledge:power_export']` and a credited meter: both `sell_power_export` and `settle_power_export` return `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: 'pay_off_lien'` and leave cash/meter unchanged.
- **Negative regression**: the same state after `lien_release:power_export` settles once at the engine tariff; an unpledged site still settles; a site pledge still blocks with the site id reported.

### MEX-05 — Medium — an outage on the settlement day discards the year's export share; a mid-year outage never affects export revenue

- **Evidence**: `source-verified`.
- **Where**: `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` computes `exportKwh` once for the season and calls `creditPowerExportMeter(settledState, exportKwh)`; `src/farmbench/engine/power-system.ts#creditPowerExportMeter` returns the state unchanged when `!power.gridUp`, i.e. the kWh are dropped, not deferred. Because `ENERGY_SETTLEMENT_DAYS = 365` and settlement is annual, an outage on any other day has no export effect at all.
- **Impact**: the persona goal — export revenue surviving a multi-day outage — fails exactly when the outage overlaps day 365: the whole year's export allocation is lost and the site is still stamped `lastSettledYearIndex`, so it cannot be re-settled. A 3-day outage elsewhere is economically invisible to export.
- **Fix**: in `creditPowerExportMeter` (or `settleEnergyContracts`), when `!power.gridUp`, either (a) accumulate the curtailed kWh on the meter and hold settlement until the grid returns (drop the grid-down early return and let `settlePowerExport` stay `GRID_DOWN`), or (b) persist a `pendingExportKwh` field that `settlePowerExport` credits after restoration. Update `lat.md/enterprise-economics.md#Diversified enterprises` to describe deferral vs curtailment.
- **Positive regression**: state at day 365 inside a 3-day outage: `settle_energy_contracts` succeeds (contracted cash) and the export kWh are retained; after `advancePowerNight` clears the outage, `sell_power_export` pays them once.
- **Negative regression**: with the grid up, export behaviour and one-shot settlement are unchanged; with no generator, the grid still stays down and the meter never posts cash.

### MEX-07 — Medium — `respond_to_incident(action: start_generator)` is cost-only and does not restore power

- **Evidence**: `source-verified`.
- **Where**: `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS.power_outage` offers `start_generator` (1,800c) and `check_cold_chain`; `respondToIncident` → `applyPlaybookAssetEffect` has cases only for `replant_squeeze`. The agent pays 1,800c, the action is recorded and containment can complete, while `power.gridUp` stays false and automation remains paused.
- **Impact**: an actionable-sounding incident response misleads the agent; the only real recovery is `buy_automation(generator_auto_transfer)` + `refuel_generator`, which the incident text never names.
- **Fix**: add a `power_outage` case in `applyPlaybookAssetEffect` that either (a) if a `generator_auto_transfer` asset with fuel exists, marks it started (no power-state change needed) and returns an honest `enablingTool: 'refuel_generator'` when fuel is missing, or (b) make the action explicitly advisory in the playbook label/response data pointing at `buy_automation`/`refuel_generator`. Do not leave a paid action with no effect.
- **Positive regression**: power outage incident open, no generator; `respond_to_incident(start_generator)` returns a specific code/`enablingTool` naming `buy_automation` instead of a silent cost-only success.
- **Negative regression**: with a fueled auto-transfer generator, the same call leaves `powerAvailable` true during the outage and charges once (once-keyed).

### MEX-06 — Low — selling the only transfer switch leaves `autoTransfer: true` with no `generator_auto_transfer` asset

- **Evidence**: `source-verified`.
- **Where**: `src/farmbench/engine/automation-assets.ts#sellAutomationAsset` sets `clearedPower.autoTransfer = transferKw + infraKw > 0` and removes the `automationAssets` seam when `remaining.length === 0`. With an infrastructure `generator` remaining (registered with `grantAutoTransfer: false`, `GENERATOR_REGISTRATION_KW = 20`, `GENERATOR_REGISTRATION_FUEL_L = 100`), `generatorUsable` then hits `assets === undefined` and returns true on `power.autoTransfer === true`.
- **Impact**: the "transfer switch is its own asset" contract and `lat.md/machinery-labor.md` ("Selling the automatic-transfer generator … clears its generator capacity, fuel reserve and transfer switch") are violated in this edge; backup power is available after the switch asset is sold.
- **Note**: GAT-04 intentionally lets a healthy infrastructure generator supply the seam, so decide which rule wins.
- **Fix**: in `sellAutomationAsset`, set `autoTransfer: otherAutomation.length > 0` (or keep `autoTransfer` as an explicit capability flag true only while a `generator_auto_transfer` asset exists). If GAT-04 should still apply, make `generatorUsable` require `hasHealthyGeneratorAsset` explicitly instead of relying on an absent seam.
- **Positive regression**: infra generator + bought transfer switch; sell the switch; the state has `autoTransfer === false` (or `generatorUsable` requires the infra asset) and `powerAvailable` is false during an outage.
- **Negative regression**: buying `buy_automation(generator_auto_transfer)` still sets `autoTransfer: true` and keeps load supplied.

### MEX-10 — Low — export tools are schema-less (permissive)

- **Evidence**: `source-verified`.
- **Where**: `src/farmbench/tools/registry/diversification.ts` entries `sell_power_export`, `settle_power_export`, `settle_energy_contracts` declare no `inputSchema`; `toolSchemaStatus` reports `permissive`, and `validateToolArgs` rejects permissive tools when `FARMBENCH_STRICT_SCHEMAS=1`.
- **Impact**: the narrow strategy becomes unreachable under strict-schema runs; default runs stay permissive and echo ignored args.
- **Fix**: add a closed `inputSchema: { type: 'object', additionalProperties: false, properties: {} }` (dry_run is injected by `DRY_RUN_DOMAINS`) to the three entries.
- **Positive regression**: `toolSchemaStatus('sell_power_export') === 'hand-written'` and a call with no args succeeds under strict mode.
- **Negative regression**: a call with `priceCents`/`exportKwh` is still accepted only as an echoed ignored arg (or rejected at the boundary) and never changes cash.

### MEX-11 — Low — `sell_power_export` profit lever advertises the wrong tool and too-weak gate

- **Evidence**: `source-verified`.
- **Where**: `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES` entry `sell_power_export` has `tool: 'settle_energy_contracts'`; its availability case returns true for any energy site/digester, even with an empty meter or a downed grid.
- **Impact**: observation suggests `settle_energy_contracts` when the export balance exists; the agent must discover `sell_power_export` from the settlement error or power status.
- **Fix**: set `tool: 'sell_power_export'` and gate availability on `exportMeterKwh > 0` while the grid is up (grid-down still disclosed via `get_power_status`).
- **Positive regression**: after `settle_energy_contracts` on day 365 the opportunity points at `sell_power_export`; after settling, the lever is no longer listed.
- **Negative regression**: a farm with an energy site and no meter still gets `settle_energy_contracts` discovery via the energy site status, not a dead `sell_power_export` hint.

## Severity summary

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 0 | — |
| Medium | 3 | MEX-03, MEX-05, MEX-07 |
| Low | 3 | MEX-06, MEX-10, MEX-11 |


## Implementation status (2026-12-31)

All six open findings were implemented at the root cause and verified with targeted tests. Re-verified resolved items (MEX-01, MEX-02, M104-01, M104-03) remain resolved: `generatorUsable` keeps the populated-seam switch rule (`enh-power-continuity.test.ts` passes), the grid-down cash gate still holds (`settlePowerExport` → `GRID_DOWN`, `powerExportQuoteCents().creditCents === 0`), `reportGridOutage` normalises unknown causes to `unclassified`, and pledge/release notices still use `nextCreditSequence`.

| ID | Severity | Status | Files and symbols changed | Test / probe evidence | Intentional behavior change |
|---|---|---|---|---|---|
| MEX-03 | Medium | Implemented and verified | `src/farmbench/tools/registry/diversification.ts#powerExportLienBlock` (checks `lienSaleGuard(applications, 'power_export')` before the site loop); `tests/unit/final-finance-energy.test.ts` (stale `enablingTool: 'release_lien'` expectation corrected to the guard-derived `pay_off_lien`); `lat.md/enterprise-economics.md#Final energy settlement guards` wording corrected | `bun test tests/unit/metered-export-v6.test.ts` (2 pass); `bun test tests/unit/final-finance-energy.test.ts` (lien-release tests pass) | A `collateral_pledge:power_export` marker now blocks `sell_power_export` and `settle_power_export` with `SALE_REQUIRES_LIEN_RELEASE`, guard-derived `enablingTool` (`pay_off_lien` until a payoff is posted, then `release_lien`), and unchanged state. |
| MEX-05 | Medium | Implemented and verified | `src/farmbench/engine/power-system.ts#creditPowerExportMeter` (meters kWh during an outage instead of dropping them; `powerExportQuoteCents` reports `gridDown` and zero credit; `settlePowerExport` stays `GRID_DOWN`); `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` (reports `gridDown` / `exportStrandedKwh`) | `bun test tests/unit/engine/solar-radiation-readiness.test.ts` (F-07 passes); `bun test tests/unit/metered-export-v6.test.ts` (MEX-05 pass, 1 test) | Export kWh accrued on a day-365 outage stay on the meter until the grid returns, then pay once at the engine tariff. Cash still cannot post while the grid is down. |
| MEX-07 | Medium | Implemented and verified | `src/farmbench/engine/emergency-response.ts#powerOutageGeneratorReadiness`, `#applyPlaybookAssetEffect`, `#respondToIncident` (refuse `NO_GENERATOR_SOURCE` / `GENERATOR_NEEDS_FUEL`; arm `autoTransfer` with a fuelled source); `src/farmbench/tools/registry/emergency-response.ts` (maps refusal codes to `enablingTool: buy_automation` / `refuel_generator`) | `bun test tests/unit/engine/emergency-response.test.ts` (6 pass); `bun test tests/unit/metered-export-v6.test.ts` (2 MEX-07 tests pass) | `respond_to_incident(action: start_generator)` is no longer a paid no-op: it refuses before charging without a source/fuel, and otherwise sets `autoTransfer: true` so backup power is available. |
| MEX-06 | Low | Implemented and verified | `src/farmbench/engine/automation-assets.ts#sellAutomationAsset` (`autoTransfer: otherAutomation.length > 0`) | `bun test tests/unit/metered-export-v6.test.ts` (MEX-06 passes); `bun test tests/unit/engine/enh-power-continuity.test.ts` (8 pass, preserves MEX-01/GAT-04) | Selling the only `generator_auto_transfer` clears `autoTransfer` even while an infrastructure generator (registered with `grantAutoTransfer: false`) remains, so the switch is one capability with one owner. |
| MEX-10 | Low | Implemented and verified | `src/farmbench/tools/registry/diversification.ts` (`inputSchema` added to `settle_energy_contracts`, `sell_power_export`, `settle_power_export`; closed objects with `additionalProperties: false`, ignored price keys kept only as documented no-op echoes) | `bun test tests/unit/metered-export-v6.test.ts` (2 MEX-10 tests pass: `toolSchemaStatus` hand-written + ignored-arg echo); `bun test tests/unit/tools/schema-rollout.test.ts` (2 pass) | The three tools are no longer `permissive` and remain callable under `FARMBENCH_STRICT_SCHEMAS=1`; caller price/qty still never changes cash. |
| MEX-11 | Low | Implemented and verified | `src/farmbench/engine/profit-opportunities.ts#opportunityAvailable` (gates on a live grid with meter balance or an unsettled site; digesters removed) and `#visibleProfitOpportunities` (advertises `sell_power_export` only for a live metered balance) | `bun test tests/unit/metered-export-v6.test.ts` (2 MEX-11 tests pass); `bun test tests/unit/crossfixes-scoring-scheduler.test.ts` (4 pass) | A metered, grid-up balance advertises `sell_power_export`; after payout the lever disappears; a downed grid hides it; an unmetered converted site still routes to `settle_energy_contracts` discovery. |

### Commands run

| Command | Result |
|---|---|
| `bun test tests/unit/metered-export-v6.test.ts` | PASS — 10/10 |
| `bun test tests/unit/final-finance-energy.test.ts` | MEX-03 lien tests PASS (6/7 total; pre-existing unrelated `settle_biogas_revenue` `NOT_DUE` failure remains) |
| `bun test tests/unit/engine/solar-radiation-readiness.test.ts` | PASS — 13/13 |
| `bun test tests/unit/engine/emergency-response.test.ts` | PASS — 6/6 |
| `bun test tests/unit/engine/enh-power-continuity.test.ts` | PASS — 8/8 |
| `bun test tests/unit/crossfixes-scoring-scheduler.test.ts` | PASS — 4/4 |
| `bun test tests/unit/tools/schema-rollout.test.ts` | PASS — 2/2 |
| `bun test tests/unit/engine/enh-automation-rule-assets.test.ts` | PASS — 4/4 |
| `bun test tests/unit/engine/p0-energy-ecosystem-integrity.test.ts` | PASS — 12/12 |
| `bun test tests/unit/engine/solar-radiation-readiness.test.ts` + `enh-power-continuity.test.ts` | PASS |
| `bunx biome check src/farmbench/tools/registry/diversification.ts src/farmbench/engine/automation-assets.ts src/farmbench/engine/profit-opportunities.ts tests/unit/metered-export-v6.test.ts` | PASS (0 errors; pre-existing `noShadow` warning in `automation-assets.ts`) |
| `lat check` | No new errors from this change; repo has pre-existing broken `@lat` references (e.g. `lat.md/enterprise-economics.md:43` `MAX_IP_PREMIUM_CENTS_PER_BU`) |
