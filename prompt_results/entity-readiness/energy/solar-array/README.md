# Solar array — individual-entity readiness audit

**Entity:** one `solar` energy site (field-converted photovoltaic installation).
**Prompt:** `prompts/plan-prompt/energy-01-solar-array.md`
**Repo:** `/workspace/farmer-bench` (TypeScript under `src/farmbench`).
**Evidence base:** current source read directly; `lat.md/` design docs; committed tests read as artifacts (never executed). No runtime probe was authorised or performed.
**Fixed persona record (declared, not executed):** seed `solar-audit-0`, ruleset `standard`, opening scenario `standard` with an empty field and funded cash, horizon 365 days. Because no dispatcher probe was authorised, the seed is recorded for reproducibility only; no claim below depends on running it.

## Overall verdict

**Partially functional.**

The solar site is catalog-backed, converted through a real structure seam, generates from the state weather stream, settles once per year, and feeds a real grid-export meter that pays at the published tariff. The core loop is wired. It is not fully functional because several gates are partial: the export settlement's grid-down gate is `powerAvailable` (so a generator can let an export settle while the grid is down), the contracted floor is non-monotonic at zero generation, conversion does not refuse fields occupied by a perennial block, pond or other enterprise use, staged conversion occupies the whole field, and settlement/export are purely manual with no Night caller or deadline alert.

## Enhancement pass

**Verdict:** Partially functional -> Partially functional (unchanged; EN-SOL-01 remains High and is shared with PE-01/EN-WIN-01).

Counts: **9 confirmed / 0 corrected / 0 invalidated / 1 new**. All EN-SOL findings were re-derived from current source. New: NEW-01 (Medium) - `diversifiedDisposalProceedsCents` multiplies the already condition-adjusted `structure.resaleValueCents` by the condition factor again, so retiring a damaged structure realizes too little (this also affects the digester branch today and the proposed EN-SOL-09 fix). No runtime probe was performed.

## Technical support vs economics (reported separately)

- **Technical support:** **Partially functional.** Every named tool (`convert_field_to_energy`, `settle_energy_contracts`, `sell_power_export`, `settle_power_export`, `get_enterprise_status`, `get_power_status`) is registered once and provider-visible, and the handler → engine → ledger → meter path exists. Gaps are gate/coverage defects, not a dead loop (details in `findings-and-fixes.md`).
- **Economic viability:** **Not established by this audit.** Source arithmetic for 1 acre solar: capital 900,000¢, contracted+export revenue at 8¢/kWh is roughly 106,000¢/yr against a published 120,000¢/yr catalog figure, implying a payback of roughly 7.5–8.5 years. This is arithmetic from source constants, not a seeded run, and one seed cannot establish entity profitability.

## Stage matrix

| # | Stage | Verdict | Evidence class |
|---|---|---|---|
| 1 | Identity and economics | Fully functional | source-verified |
| 2 | Field conversion and structure | Partially functional | source-verified |
| 3 | Generation physics | Fully functional | source-verified |
| 4 | Weather dependence | Fully functional | source-verified |
| 5 | Contract settlement | Partially functional | source-verified |
| 6 | Export meter and power | Partially functional | source-verified |
| 7 | NAV, decommission and resale | Partially functional | source-verified |
| 8 | Observation and alerts | Partially functional | source-verified |
| 9 | Failure modes and recovery | Partially functional | source-verified |
| 10 | Profit, invariants and repeatability | Partially functional | source-verified |

## Top findings

1. **EN-SOL-01 (High)** Export settlement gates on `powerAvailable`, not `gridUp`; with a usable generator an export pays cash during a grid outage. `src/farmbench/engine/power-system.ts#settlePowerExport` (line 624).
2. **EN-SOL-02 (Medium)** Contracted-floor revenue is non-monotonic: zero generation pays `annualRevenue × 0.4`, while any small positive generation collapses `contractedShare` toward 0.5 and can pay less. `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` (lines 822-828).
3. **EN-SOL-03 (Medium)** `convertFieldToEnergy` refuses `cropStand` and `energyUse` only; a field holding a perennial block, fish pond or `enterpriseUse` can be converted, leaving the old asset NAV in place while adding the energy structure. `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy` (lines 583-592).
4. **EN-SOL-04 (Medium)** A staged conversion (`acres` < field size) still writes `energyUse` on the whole field, so the entire field stops cropping while only the staged acres earn. `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy` (lines 660-668).
5. **EN-SOL-05 (Low)** Reported `navDeltaCents` is `energyNavDeltaCentsPerAcre × acres`, which counts one year of revenue as an asset and does not match `computeNav` (structure basis minus payable). `src/farmbench/engine/diversified-enterprises.ts#energyNavDeltaCentsPerAcre`.
6. **EN-SOL-06 (Low)** `get_enterprise_status` advertises `settle_energy_contracts` for a farm with only a digester, and the `energyExport` observation slice is always present because it is gated on the constant `digesterNavDeltaCents() > 0`. `src/farmbench/engine/observe-views.ts` (line 1268).

## Files written

- `README.md`
- `stage-01-identity-and-economics.md` … `stage-10-profit-invariants-repeatability.md`
- `findings-and-fixes.md`
- `verification.md`
