# Power export meter — findings and fixes

Source-verified unless noted. No runtime confirmation.

---

## PE-01

**Title:** Grid-down export gate uses `powerAvailable`, so backup power lets a meter settle during an outage.

**Severity:** High.

**Exact location:** `src/farmbench/engine/power-system.ts#settlePowerExport` (line 624); `#powerAvailable` (215-224).

**What the prompt/code claims:** The prompt requires "a grid-down meter must not mint export cash". The code comment at 622-623 says an export needs a live grid.

**What current source actually does:** `powerAvailable` is true when `gridUp` is false if an automatic-transfer generator has fuel and capacity ≥ installed automation load. Export settlement therefore proceeds while `gridUp === false`. The committed test F-03 (`tests/unit/energy-fixes-export.test.ts` 72-93) uses `generatorKw: 0` and asserts `powerAvailable` false, so the generator case is untested.

**Why it matters:** Pays cash for a grid export that cannot physically occur (anti-islanding); defeats an explicit gate and the outage alert's stated intent. Bounded by the meter balance, so not an unbounded mint, but it is an incorrect cash post.

**Exact fix:** In `settlePowerExport`, reject `GRID_DOWN` whenever `state.extendedSystems?.power !== undefined && state.extendedSystems.power.gridUp === false`, before the generator/load check.

**Positive regression scenario:** `{gridUp:false, generatorKw:20, generatorFuelL:100, autoTransfer:true}`, meter 1,000 → `GRID_DOWN` (`PRECONDITION_FAILED` at tool), cash and meter unchanged.

**Negative regression scenario:** `gridUp:true`, meter 1,000 → ok, 8,000¢ posted, meter zeroed, second call `NO_POWER_EXPORT`.

Re-verified: `power-system.ts:624` (gate) and `powerAvailable` 215-224 (source-verified). Same canonical issue as EN-SOL-01 and EN-WIN-01; fix once in the engine, not per report.

---

## PE-02

**Title:** Pending export balance has no alert, deadline or automatic settlement.

**Severity:** Medium.

**Exact location:** `#settlePowerExport` callers (only `diversification.ts`); absence in `src/farmbench/engine/observe-alerts.ts`.

**What the prompt/code claims:** The export meter should be a complete operational loop with observation of the balance and the enabling tool.

**What current source actually does:** The meter is credited during `settle_energy_contracts` but paid only when the agent calls `sell_power_export`/`settle_power_export`. No Night system settles it and no deadline alert names it (only outage alerts exist).

**Why it matters:** A real metered balance can sit unpaid indefinitely with no deadline pressure.

**Fix:** Add a named deadline/alert (or year-end Night settlement) when `exportMeterKwh > 0`, with `enablingTool: sell_power_export`.

**Positive regression:** Meter > 0 → alert with the quote and enabling tool.

**Negative regression:** Meter 0 → no alert.

Re-verified: `settleEnergyContracts` and `settlePowerExport` have no caller outside `tools/registry/diversification.ts` (source-verified); no export-meter deadline exists in `observe-alerts.ts`. The only nudge is the `sell_power_export` profit opportunity (`profit-opportunities.ts:351-355, 636-641, 941-945`), which is not a deadline or settlement.

---

## PE-03

**Title:** Export meter fields are not validated by invariants.

**Severity:** Low.

**Exact location:** `src/farmbench/engine/state/invariants-extra.ts#assertLeverageState` (350-363).

**What the prompt/code claims:** Meter, receivable and cash survive the tick and year boundary.

**What current source actually does:** Only `outageDaysRemaining`, `generatorKw` and `generatorFuelL` are validated. `exportMeterKwh`, `exportedKwh`, `exportCreditCents`, `exportCreditTotalCents`, `exportCreditSequence` and `lastExportSequence` are unvalidated.

**Why it matters:** A negative or non-integer meter or an inverted sequence could corrupt settlement or re-open a paid balance.

**Fix:** Require each to be a non-negative safe integer and `lastExportSequence <= exportCreditSequence`.

**Positive regression:** `exportMeterKwh: -1` is rejected.

**Negative regression:** A normal settled state passes.

Re-verified: `invariants-extra.ts#assertLeverageState` 350-363 validates only `outageDaysRemaining`, `generatorKw` and `generatorFuelL` (source-verified); `assertDiversifiedState` 244-331 does not cover `PowerState` meter fields either.

---

## PE-04

**Title:** Lien block fires before the balance check and names `release_lien` rather than the payoff step.

**Severity:** Low.

**Exact location:** `src/farmbench/tools/registry/diversification.ts#powerExportLienBlock` (83-96), `settlePowerExportTool` (110-125).

**What the prompt/code claims:** The lien guard should apply where export proceeds are encumbered.

**What current source actually does:** It checks liens before `settlePowerExport`, so with a pledged site and an empty meter the agent gets `SALE_REQUIRES_LIEN_RELEASE` (enabling `release_lien`) instead of `NO_POWER_EXPORT`. `lienSaleGuard` itself returns `pay_off_lien`, and `release_lien` is gated on a payoff artifact.

**Why it matters:** Misleading recovery path and an irrelevant rejection when there is nothing to settle.

**Fix:** Run the lien check only after confirming `exportableKwh > 0`, and use the guard's own `enablingTool` (or lead with `pay_off_lien`).

**Positive regression:** Empty meter + pledged site → `NO_POWER_EXPORT`.

**Negative regression:** Positive meter + pledged site → `SALE_REQUIRES_LIEN_RELEASE` with a valid recovery tool.

Re-verified: `diversification.ts:83-96` (block), `:110` (runs before `:126` settlement), `:119-125` (returns `release_lien`); `lender.ts:824` adds `enablingTool: 'pay_off_lien'` to the guard result (source-verified).

---

## PE-05

**Title:** Status advertises the settlement tool when no balance exists.

**Severity:** Low.

**Exact location:** `src/farmbench/tools/registry/operations.ts#get_power_status` (lines 879, 885).

**What the prompt/code claims:** Observations disclose the next enabling tool.

**What current source actually does:** `enablingTool: 'settle_power_export'` is returned unconditionally, and `standaloneSurplus.enablingTool` also points there although `creditStandalonePowerSurplus` has no public settlement path (documented advisory).

**Why it matters:** The agent is pointed at a tool that will reject with `NO_POWER_EXPORT`.

**Fix:** Return `settle_power_export` only when `exportQuote.exportableKwh > 0`, otherwise the upstream `settle_energy_contracts` (or `convert_field_to_energy` when no site exists).

**Positive regression:** Empty meter → enabling tool is the upstream step.

**Negative regression:** Positive meter → `settle_power_export`.

Re-verified: `operations.ts:879` and `:885` return `settle_power_export` unconditionally (source-verified). The same unconditional advertisement exists in the `energyExport` observation slice (`observe-views.ts:1267-1277`), covered by NEW-01 below and by EN-SOL-06/EN-WIN-08.

---

## PE-06

**Title:** Duplicate same-year settlement without a new credit reports `NO_POWER_EXPORT`, not `ALREADY_SETTLED`.

**Severity:** Low.

**Exact location:** `#settlePowerExport` (635-665).

**What the prompt/code claims:** A duplicate returns a specific rejection.

**What current source actually does:** The `ALREADY_SETTLED` branch requires `quote.exportableKwh > 0`; after a settlement the meter is zero, so a repeat returns `NO_POWER_EXPORT`. It still pays nothing.

**Why it matters:** Minor diagnostic imprecision.

**Fix:** Track the last settled year and return `ALREADY_SETTLED` whenever `lastExportYearIndex === clock.yearIndex` and no newer sequence exists, regardless of the current meter.

**Positive regression:** Immediate repeat → `ALREADY_SETTLED`.

**Negative regression:** A new credit in the same year still settles.

Re-verified: `power-system.ts:635-655` requires `quote.exportableKwh > 0` for `ALREADY_SETTLED` and `:698` zeroes the meter on success (source-verified), so an immediate repeat falls through to `NO_POWER_EXPORT`.

---

## New findings (enhancement pass)

## NEW-01

**Title:** `energyExport` observation slice is always emitted because its gate is a constant, so it advertises `settle_power_export` with an empty meter.

**Severity:** Low.

**Evidence class:** source-verified.

**Exact location:** `src/farmbench/engine/observe-views.ts:1267-1277` (`exportQuote.exportableKwh > 0 || digesterNavDeltaCents() > 0`, `enablingTool: 'settle_power_export'`); `src/farmbench/engine/diversified-enterprises.ts:927-933` (`digesterNavDeltaCents()` = 1,000,000 + 1,200,000 − 2,000,000 = 200,000, constant).

**What current source actually does:** `digesterNavDeltaCents()` is a constant positive number, so the slice is emitted even with no digester and no export meter, and it always names `settle_power_export` - a tool that rejects with `NO_POWER_EXPORT` on an empty meter.

**Why it matters:** Agent friction: a guaranteed rejection is advertised as the next step. It also contradicts the "disclose the next enabling tool" rule.

**Fix:** Gate the slice on real state (`exportMeterKwh > 0 || digesters.length > 0`) and derive `enablingTool` from that state (`settle_energy_contracts` when there is no meter balance, `settle_biogas_revenue` for digester-only).

**Positive regression scenario:** An empty farm emits no `energyExport` slice.

**Negative regression scenario:** A farm with `exportMeterKwh > 0` still emits the slice with the correct quote and `settle_power_export`.

**Cross-report note:** Same root cause as EN-SOL-06 (solar) and EN-WIN-08 (wind); treat those as the canonical IDs and fix once.

---

## Enhancement pass summary

| ID | Original severity | Disposition |
|---|---|---|
| PE-01 | High | Confirmed - `power-system.ts:624`, `powerAvailable` 215-224 |
| PE-02 | Medium | Confirmed - no Night caller; no export deadline alert |
| PE-03 | Low | Confirmed - `invariants-extra.ts:350-363` |
| PE-04 | Low | Confirmed - `diversification.ts:83-96, 110, 119-125` |
| PE-05 | Low | Confirmed - `operations.ts:879, 885` |
| PE-06 | Low | Confirmed - `power-system.ts:635-665, 698` |
| NEW-01 | Low | New - constant-gated `energyExport` slice |

Counts: 6 confirmed / 0 corrected / 0 invalidated / 1 new. Fix assessments: all proposed fixes are valid as written (PE-01's fix is shared with EN-SOL-01/EN-WIN-01 and must be applied once in `power-system.ts`; it does not change `powerAvailable` for automation). No runtime probe was performed; all dispositions are source-verified.
