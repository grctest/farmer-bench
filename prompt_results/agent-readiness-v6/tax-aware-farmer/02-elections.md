# Stage 2 - Elections

Persona chooses a depreciation election. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Item | Source | Notes |
| --- | --- | --- |
| Election mutation | `set_tax_election` (`src/farmbench/tools/registry/finance-tax.ts:103-154`) -> `src/farmbench/engine/tax.ts#applyTaxElection` (`262-334`) | one asset class per crop year |
| What-if | `get_tax_forms` (`finance-filings.ts:88-201`) -> `#validateTaxElection` (`190-246`) | validates, never mutates |
| Election state | `#taxElectionState` (`141-171`), `#recordedTaxElectionAssetClass` (`127-139`), `TAX_ELECTION_PREFIX` (`42`) | marker `tax_election:<year>:<class>` |
| Calibrated table | `CALIBRATED_TAX.macrsLifeYears` machinery 7 / grain_bin 10 / single_purpose_structure 10; `bonusDepreciationPctByYear` 2025: 40, 2026: 20; §179 cap 122,000,000c; phase-out 305,000,000c | `calibrated-finance.ts:429-443` |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | asset class validated against the MACRS table; invalid -> `INVALID_ASSET_CLASS` | pass | `applyTaxElection:287-289` | source-verified |
| Reachable | requires recorded purchase basis (> 0) | pass | `290-292` | source-verified |
| Once per year | a second election in the same crop year -> `ALREADY_ELECTED` | pass | `293-301` | source-verified |
| Authority | caller cost/expensing assertions are validated and echoed, never used | pass | `272-279,302-318`; `validateTaxElection:190-246` | source-verified |
| Effective | the elected asset class chooses the MACRS life used in the deduction | pass | `taxElectionState:152-157`; `recordedTaxElectionAssetClass` | source-verified |
| Effective | the agent can choose expense-versus-depreciate | **no** - the split is derived (full §179 up to cap, bonus on the remainder, straight-line on what is left); the election only picks a life | `147-157` | source-verified |
| Effective | the deduction is annual rather than cumulative | **fail** (TAX-05) | `146-157` | source-verified |
| Observable | marker prefix and election returned | pass | `finance-tax.ts:130-151` | source-verified |
| Durable | marker persists in `programsState.applications` | pass | `319-325` | source-verified |

## Trace

1. `set_tax_election` reads `assetClass` plus optional caller `expensingLimitCents`/`assetCostCents` and calls `applyTaxElection`.
2. `applyTaxElection` derives the current election, rejects an unknown class, no basis and a same-year repeat, validates caller figures against basis/calibrated cap, appends `tax_election:<year>:<class>`, and returns the re-derived election.
3. `taxElectionState` sums all recorded purchase bases, applies the §179 cap/phase-out, computes bonus on the remainder for the current tax year, straight-lines the rest over the elected useful life, and publishes the prepaid-input cap, ag assessment and qualified-farmer flag.
4. `get_tax_forms` runs `validateTaxElection` as a what-if with caller inputs and echoes them as ignored.
5. Nothing in the election path posts; the deductions are consumed later by the return.

## Notes

- The §179 table is calibrated in dollars-scale cents (cap 122,000,000c = $1.22M); the bonus table is keyed by a synthetic tax year `2025 + yearIndex` (`taxYearFor`, `tax.ts:87-89`), so a multi-year run ages out of the table to 0% bonus after 2026.
- Because the MACRS life changes the straight-line portion only, the election has a small effect compared with the §179 and prepaid-cap deductions, which are basis/income-driven regardless of the class.
