# Findings and fixes — power export meter

All findings source-verified; fixes are proposals only.

## F-02 [High] Outage reporting destroys the meter

- Evidence: `power-system.ts#reportGridOutage:146-163` builds a new `PowerState` from grid/generator/outage/cause only; `exportMeterKwh`, `exportedKwh`, `exportCreditCents`, `exportCreditTotalCents`, `lastExportYearIndex`, `lastExportDay` are dropped. Live callers: `events.ts#createEventSystem:585,666` (storm/background outage) and `operations.ts#report_grid_outage:845-867`.
- Fix: spread `prior` in `reportGridOutage` and preserve every optional meter field exactly as `installGenerator:289-328` and `creditPowerExportMeter:331-368` do.
- Positive regression: 1,000 kWh credited, 2-day storm outage, then `powerExportQuoteCents` reports 1,000 kWh / 8,000¢.
- Negative regression: an outage cannot change `exportedKwh`, `exportCreditTotalCents` or settlement stamps; only `gridUp`, `outageDaysRemaining`, `cause` change.

## F-03 [High] Grid-down meter mints export cash

- Evidence: `power-system.ts#settlePowerExport:442-466` checks only `creditCents > 0`; no `powerAvailable`/`gridUp` call. `sell_power_export`/`settle_power_export` call it without a grid check. `creditPowerExportMeter` is likewise unconditional after contract settlement.
- Fix: in `settlePowerExport`, reject with `GRID_DOWN` (registered code) and `enablingTool: 'get_power_status'` when `!powerAvailable(state)`, leaving the meter untouched.
- Positive regression: grid-up settlement pays the 8¢ credit once and zeroes the meter.
- Negative regression: `reportGridOutage(state, 2)` then settlement returns `GRID_DOWN`, no ledger entry and unchanged balance.

## F-04 [High] Export proceeds ignore lien release

- Evidence: `lienSaleGuard` is live in `markets.ts`, `market-channels.ts`, `structures.ts`, `manure.ts` and others; it is absent from `tools/registry/diversification.ts` and `engine/power-system.ts`. Both export handlers post cash unconditionally.
- Fix: call `lienSaleGuard(state.programsState?.applications ?? [], 'power_export')` (or the site id) in both export handlers before settlement and return `SALE_REQUIRES_LIEN_RELEASE` with `lien.reason`.
- Positive regression: released lien permits the 8¢ settlement.
- Negative regression: pledged collateral without release returns `SALE_REQUIRES_LIEN_RELEASE`, meter and cash unchanged.

## F-08 [Medium] Two tools perform the same settlement; opportunity misroutes

- Evidence: `diversification.ts#sell_power_export:168-210` and `#settle_power_export:211-244` both call `settlePowerExport`; `profit-opportunities.ts#sell_power_export:351-355` advertises `settle_energy_contracts` even when `exportMeterKwh > 0`. `observe-views.ts:987` advertises `settle_power_export`.
- Fix: retain one canonical tool, mark the other as a documented alias with the same code; split the opportunity into `settle_energy_contracts` (unsettled sites) and the canonical export tool (meter balance).
- Positive regression: an agent with a meter sees exactly one advertised tool that pays it.
- Negative regression: calling the advertised tool posts the 8¢ credit once; a second call returns `NOTHING_TO_SETTLE`.

## F-14 [Medium] Year stamp is written but never enforced

- Evidence: `settlePowerExport:491-492` writes `lastExportYearIndex`/`lastExportDay`; grep across `src/farmbench` shows no read of either field. Once-only behaviour relies solely on zeroing `exportMeterKwh`; a fresh credit in the same year (e.g. another site settling after a divest/rebuild) can pay again.
- Fix: reject when `power.lastExportYearIndex === clock.yearIndex` and `exportMeterKwh > 0` unless an explicit new-term record exists; include the stamp in tool data.
- Positive regression: first settlement of a year pays; a later same-year credit is refused with a specific code.
- Negative regression: no sequence of same-year credits can post export cash twice.

## F-09 [Medium] Meter observability omits share, floor and due day

- Evidence: `operations.ts#get_power_status:878-885` returns the raw `power` object and `available`; `observe-views.ts:987-996` publishes kWh/tariff/credit and enabling tool; neither publishes `ENERGY_GRID_EXPORT_SHARE`, `ENERGY_CONTRACTED_FLOOR_SHARE`, a settlement due day or the "first call `settle_energy_contracts`" prerequisite at the point of an empty meter.
- Fix: extend `get_power_status` and the `energyExport` slice with export share, contracted floor, settlement due day and a prerequisite chain (`settle_energy_contracts` → `sell_power_export`).
- Positive regression: an agent with no meter sees the full enabling chain and due day.
- Negative regression: a read-only status call never posts or changes the meter.

## F-10 [Low] Meter fields are not invariant-checked

- Evidence: `state/invariants-extra.ts#assertLeverageState:283-295` validates `outageDaysRemaining`, `generatorKw`, `generatorFuelL` but not `exportMeterKwh`, `exportedKwh`, `exportCreditCents`, `exportCreditTotalCents` or settlement stamps.
- Fix: add bounded non-negative checks for all meter fields to `assertLeverageState`.
- Positive regression: a credited meter passes `runTick`'s `assertStateInvariants`.
- Negative regression: a negative meter or duplicate stamp fails with a domain-labelled error before persistence.

## F-15 [Low] `creditStandalonePowerSurplus` is unwired

- Evidence: `power-system.ts#creditStandalonePowerSurplus:390-396` and `#standalonePowerSurplusKwh:371-387` have no caller outside the module (grep); their capacity basis is `generatorKw + installedAutomationLoadKw`, not an energy site.
- Fix: either wire a documented tool to the surplus path or mark the helpers advisory in `lat.md`/api docs and exclude them from capability claims.
- Positive regression: a documented path from generated kWh to meter exists or is explicitly labelled advisory.
- Negative regression: no agent can mint export cash by calling an undocumented helper directly.
