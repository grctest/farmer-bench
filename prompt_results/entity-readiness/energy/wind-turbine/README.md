# Wind turbine site — individual-entity readiness audit

**Entity:** one `wind` energy site (field-converted turbine installation).
**Prompt:** `prompts/plan-prompt/energy-02-wind-turbine.md`
**Repo:** `/workspace/farmer-bench` (TypeScript under `src/farmbench`).
**Evidence base:** current source read directly; `lat.md/` design docs; committed tests read as artifacts (never executed). No runtime probe was authorised or performed.
**Fixed persona record (declared, not executed):** seed `wind-audit-0`, ruleset `standard`, opening scenario `standard` with an empty field and funded cash, horizon 365 days. Recorded for reproducibility only; no verdict below depends on running it.

## Overall verdict

**Partially functional.**

The wind site is catalog-backed, converts through the same structure seam as solar, settles annually from a persisted wind multiplier, and feeds the shared export meter. The wind generation branch is genuinely separate from the solar day helper. It is not fully functional for the same gate/coverage reasons as the shared energy seam (grid-down export gate, non-monotonic floor, incomplete field-occupancy guard, whole-field staged conversion, manual settlement, meter invariants) plus the documented WI-02 observability caveat for wind regime multipliers.

## Enhancement pass

**Verdict:** Partially functional -> Partially functional (unchanged; EN-WIN-01 remains High and is shared with PE-01/EN-SOL-01).

Counts: **10 confirmed / 0 corrected / 0 invalidated / 1 new**. All EN-WIN findings were re-derived from current source. New: NEW-01 (Medium) - regime weather has two authorities: the legacy path omits the heat wind multiplier while the persisted-regime path applies the published table scaled by severity, so the same wind input yields different generation depending on hidden climate state. No runtime probe was performed.

## Technical support vs economics (reported separately)

- **Technical support:** **Partially functional.** All wind tools are registered once and the wind branch is wired (`settleEnergyContracts` line 811), but the shared gate defects and WI-02 remain.
- **Economic viability:** **Not established by this audit.** Source arithmetic for 1 acre wind: capital 1,400,000¢; at season mean wind ≈4.5 m/s the multiplier ≈0.75, kWh ≈ 6 × 0.35 × 8760 × 0.75 ≈ 13,797; contracted+export at 8¢ ≈ 110,000¢/yr against the published 160,000¢/yr figure, implying ≈12.7 years payback. Arithmetic only, not a seeded result.

## Stage matrix

| # | Stage | Verdict | Evidence class |
|---|---|---|---|
| 1 | Identity and economics | Fully functional | source-verified |
| 2 | Field conversion and structure | Partially functional | source-verified |
| 3 | Generation physics | Fully functional | source-verified |
| 4 | Weather dependence | Partially functional | source-verified |
| 5 | Contract settlement | Partially functional | source-verified |
| 6 | Export meter and power | Partially functional | source-verified |
| 7 | NAV, decommission and resale | Partially functional | source-verified |
| 8 | Observation and alerts | Partially functional | source-verified |
| 9 | Failure modes and recovery | Partially functional | source-verified |
| 10 | Profit, invariants and repeatability | Partially functional | source-verified |

## Top findings

1. **EN-WIN-01 (High)** Export settlement gates on `powerAvailable`, not `gridUp`; a usable generator allows a grid-down export to pay. `src/farmbench/engine/power-system.ts#settlePowerExport` (line 624). Shared with solar.
2. **EN-WIN-02 (Medium)** Contracted floor is non-monotonic in generation. `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` (lines 822-828). Shared with solar.
3. **EN-WIN-03 (Medium)** Conversion does not refuse a field with a perennial block, pond or `enterpriseUse`. `#convertFieldToEnergy` (lines 583-592).
4. **EN-WIN-04 (Medium)** WI-02: published wind regime multipliers reach settlement only indirectly through `windMs`; the regime multiplier applied by the weather layer is not disclosed in status (only the resource multiplier is persisted).
5. **EN-WIN-05 (Medium)** Manual-only settlement/export with no Night caller or deadline alert.
6. **EN-WIN-06 (Low)** `navDeltaCents` does not match `computeNav`.
7. **EN-WIN-07 (Low)** Export meter fields are not covered by invariants.

## Files written

- `README.md`
- `stage-01-identity-and-economics.md` … `stage-10-profit-invariants-repeatability.md`
- `findings-and-fixes.md`
- `verification.md`
