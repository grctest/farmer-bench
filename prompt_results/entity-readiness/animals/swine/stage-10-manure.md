# Stage 10 — Byproducts and manure

## Scope

1.5 kg/head/day manure, N/P/K, persisted stock, land application setbacks and
nutrient plan, no double credit, invariant handling, ledger visibility.

## Evidence matrix

| Gate | Result | Evidence class | Notes |
|---|---|---|---|
| Exposed | Pass | source-verified | `apply_manure`, `manage_manure_storage`, `sell_bulk_lot` |
| Reachable | Pass | source-verified | herd `manureKg` accrues; storage registration; fields with setbacks `distanceToWaterM` |
| Executed | Pass | source-verified | tick accrual; `apply_manure` draws from `manureKg` and credits soil N/P/K |
| Effective | Pass | source-verified | swine profile `swine_liquid_pit` 50/35/30 lb per 1,000 gal, 95% year-1 N; winter/setback cut efficacy and record violation |
| Observable | Pass | source-verified | `manureKg`, `get_manure_applications`, warnings/payloads |
| Settled & durable | Pass | source-verified | ledger handling debit once/head/night; application records validated by invariants |
| Repeatable | Pass | source-verified | per Night, per application |

## Trace

| Layer | Detail | Symbol | Evidence |
|---|---|---|---|
| Accrual | tick passes `manureKgPerHead = daily_manure_kg_per_head/4` per phase and `finalizeHerdTick` accumulates; swine catalog 1.5 kg/day | `livestock-tick.ts:1665`; `animals.json:104` | source-verified |
| Handling wage | Night posts `MANURE_HANDLING_CENTS_PER_HEAD_DAY` (1¢) × head once-keyed `MANURE-HANDLING:<herd>:<year>-<day>` | `livestock-tick.ts:1704-1732`; `livestock-constants.ts:49` | source-verified |
| Profile | `MANURE_PROFILES.swine_liquid_pit` | `manure-application.ts:69-110` | source-verified |
| Application | `apply_manure` validates profile/units, setbacks, winter ban, incorporation; debits `manureKg`, credits field soil | `tools/registry/manure.ts:400-780` | source-verified |
| Invariants | herd `manureKg` finite ≥0; storage mass conservation; application records arithmetic | `invariants-livestock.ts:539`; `manure-invariants.ts` | source-verified |
| Ledger | handling labour debit; violations recorded; nutrient credit via soil (not cash) | `postLedgerEntry` | source-verified |
| Siting | manure setback check; unknown distances warn and cut efficacy | `manure-application.ts`; `manure.ts:538-600` | source-verified |

## Findings

- **SW-05 (Medium)** — the facility's `design_head_capacity`/`au_factor` feed
  MMP classification but not density or welfare; facility registration exists
  but is a free label.

## Verdict

**Fully functional** for manure accrual, nutrient profile, setback/winter
application and invariant coverage.

