# Gate 9 — Settled and durable

**Required proof**: repairs, maintenance, energy/liability entries, receivables and NAV post once and survive replay/year rollover.

**Verdict**: Functional (source-verified).

## Ledger settlement paths

| Event | Posting | Debit / credit | Once / idempotency | Evidence |
|---|---|---|---|---|
| Register infrastructure | `register_infrastructure_asset` → `postLedgerEntry` | `structures` / `cash` (registration quote) | duplicate asset id refused; tool re-entry creates new id unless caller repeats | source-verified |
| Repair infrastructure | `repairInfrastructureAsset` | `repairs` / `cash` (`repairCostCents`) | refused when not failed and 100; no work-order marker needed | source-verified |
| Build grain bin | `buildGrainBinStructure` | `structures` / `cash` (once) | duplicate structure id refused | source-verified |
| Automation purchase | `buyAutomationAsset` | `equipment` / `cash` (capital) | duplicate kind/link + `ALREADY_INSTALLED` | source-verified |
| Automation annual maintenance | `chargeAutomationAnnualMaintenance` | `utilities` / `cash` | per-asset `lastMaintenanceYearIndex` | source-verified |
| Automation service | `serviceAutomationAsset` | `equipment` / `cash` (pro-rated) | refused at 100 condition | source-verified |
| Automation sale | `sellAutomationAsset` | `cash` / `equipment` (condition-scaled) | removes asset; rebuilds power | source-verified |
| Sensor purchase | `buy_sensor` (tool) | `equipment` / `cash` (catalog `costCents`) | duplicate active sensor refused | source-verified |
| Sensor recalibration | `recalibrateSensor` | `repairs` / `cash` 3,500 | residual drift; expired refused | source-verified |
| Generator refuel | `refuel_generator` | `fuel_expense` / `inventory` and `fuel_expense` / `cash` | tank cap; yard stock first | source-verified |
| Outage night fuel | `advancePowerNight` | `utilities` / `cash` (litres cost) | decrements `outageDaysRemaining`, once per night | source-verified |
| Energy conversion | `convertFieldToEnergy` | `equipment`/`cash` and `losses`/`accounts_payable` | `energy-capital:<key>` and `decommissionBookingOnceKey` ledger keys | source-verified |
| Energy settlement | `settleEnergyContracts` | `cash` / `other_income` per site | `energySettlementOnceKey(site, yearIndex)` + `lastSettledYearIndex` | source-verified |
| Energy export | `settlePowerExport` | `cash` / `other_income` | `powerExportSettlementOnceKey(year, creditSequence)` | source-verified |
| Digester build / revenue | `buildDigester` / `settleBiogasRevenue` | `equipment`/`cash`, `losses`/`AP`; `cash`/`other_income`; inventory entries | `digester-capital:`, `decommissionBookingOnceKey`, `biogasSettlementOnceKey` | source-verified |
| Flood protection | `protect_flood_assets` | debit `repairs` / credit `cash` 25,000 | per call; `floodProtected` consumed once | source-verified |
| Tile repair | `repair_tile` | `repairs` / `cash` (8% install) | requires `tileBlowout===true` | source-verified |

## NAV

`computeNav` (`scoring.ts`) includes:
- `infrastructureAssetNavCents` inside `structures` (linked assets excluded to avoid double count);
- `automationAssets` residual;
- `sensors` residual (`sensorCapitalCents`);
- `power` export receivable via `powerExportQuoteCents().creditCents`;
- `structured` energy/digester structures and `accounts_payable` decommission liabilities.

`forcedLiquidationNav` includes the same buckets (see `scoring.ts` liquidation breakdown) so holding and liquidation bases agree.

## Replay / retry

- The dispatcher computes an idempotency key from tool name, arguments, phase and round; a repeated call with the same `callId` returns the cached result (`runner/dispatcher.ts#invokeTool`).
- Ledger once keys protect maintenance, energy, export, decommission and digester postings against re-entry.
- `applyInfrastructureConstruction` is bound to `lastConstructWorkOrderId` and `constructYearIndex`.
- Year rollover: year-indexed stamps re-arm; annual maintenance re-charges; energy settlement re-opens.
- No repair double-charge found: after a repair the asset is at 100 and not failed, so the tool returns `PRECONDITION_FAILED` / `NO_REPAIR_NEEDED`.

## Gaps

- F7: digester settlement is tool-only and not auto-settled at year-end (no durable auto path).
- F3: runoff stamps are not cleared, so "durable" history has no disposal cost.
- F4: disposal leaves field derate stale, so a disposal + recompute path is not exact until another asset mutation.

## Evidence

Source-verified. No runtime probe; no replay/730-day run executed.
