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
