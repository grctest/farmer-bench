# Stage 3 - Spot checks

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Partially functional.** The 5% tolerance math, over/under codes, zero-planted refusal and one-per-crop/year withholding notices are correct, and preview and settlement share the same helpers. The planted evidence, however, falls back to base acres, so the check is tautological in a fallow year, and zone plantings count whole-field acres.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Effective | evidence precedence | - | `fsaPlantedAcresForCrop` | none | `postFsaArcPlc`; readout | - | standing > history > base | - | `programs.ts:1138-1169` | source-verified |
| Effective | tolerance | `FSA_ACREAGE_SPOT_TOLERANCE_PCT` 5 | `acreageSpotCheck` | none | same | - | code | - | `programs.ts:895-920, 1721-1769` | source-verified |
| Effective | zero planted | - | - | none | same | - | `PLANTED_ACRES_MISMATCH`, variance 100 | - | `programs.ts:1734-1744` | source-verified |
| Effective | over/under codes | - | - | none | same | - | `FILED_EXCEEDS_PLANTED` vs `PLANTED_ACRES_MISMATCH` | - | `programs.ts:1759-1768` | source-verified |
| Effective | withheld notice | - | - | none | Night | - | `FSA_SPOT_CHECK_CODE` once per crop/year | - | `programs.ts:1566-1587` | source-verified |
| Observable | preview | `get_fsa_payment` | `fsaPaymentReadout` | none | - | - | same result | - | `engine/fsa.ts#fsaPaymentReadout`; `finance.ts:1727` | source-verified |
| Effective | harvested crop | - | field history | - | - | history at harvest | - | - | `programs.ts:1154-1164` | source-verified |
| Effective | leased acres | - | uses `state.fields` | - | - | - | - | - | `programs.ts:1147` | source-verified |

## Trace

- Evidence prefers a standing crop, then this crop year's field history, then the base-acre record (`programs.ts:1138-1169`).
- `acreageSpotCheck` refuses non-positive filed acres, treats zero planted as a mismatch with variance 100, computes `|filed - planted| / planted` rounded to 2 dp, passes at <= 5%, and returns `FILED_EXCEEDS_PLANTED` for over-filing or `PLANTED_ACRES_MISMATCH` for under-filing (`programs.ts:1721-1769`).
- Settlement runs the same helpers on day 215, after the eligibility gate, and emits one deduped withholding notice per crop and year (`programs.ts:1528-1587`).
- `get_fsa_payment` previews the identical readout (`finance.ts:1727`; `fsa.ts#fsaPaymentReadout`).

## Findings

- **AC-03 (Medium).** The base-acre fallback means a filed report equal to base acres always passes, even with zero planted crop, and the ARC/PLC payment then posts from base acres and APH (`programs.ts:1163-1168, 1560-1618`). The spot check cannot distinguish "accurate report" from "nothing planted". Fix: report `base_acres` as a distinct advisory source and refuse payment when no standing/history evidence exists.
- **AC-04 (Medium).** A field with any matching history entry contributes its whole `field.acres` even if only a zone was planted (`programs.ts:1147-1161`). Fix: use zone acreage from `zoneHistories`/zone stands.
- **AC-08 (Low).** Under-filing beyond tolerance reuses `PLANTED_ACRES_MISMATCH`, the same code as zero-planted; a dedicated under-filing code would be clearer (`programs.ts:1761-1762`).
