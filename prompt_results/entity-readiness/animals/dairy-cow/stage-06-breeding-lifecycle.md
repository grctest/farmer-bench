# Stage 6 — Breeding and lifecycle timing

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. Finding DC-01 (two dry-off authorities).

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| 283-d gestation, 305-d lactation, 60-d dry period | `catalog/data/animals/animals.json`, `engine/livestock-breeding.ts:37`, `calibrated-livestock.ts:241-248` | source-verified |
| `dairyDryOffDue` = day 245; used by tick | `calibrated-livestock.ts:241`, `livestock-tick.ts:855` | source-verified |
| `advanceHerdGestation` uses `shouldDryOff` default 0 → day 305, resets to 305 | `livestock-breeding.ts:10/:257-259`, `dairy-operations.ts:539` | source-verified |
| Wood curve peak ~85–100 lb/day at days 50–60; 40→680 kg over 730 d | `calibrated-livestock.ts` (`woodLactationYieldLbPerDay`), `livestock-growth.ts:111-121` | source-verified |

## Full trace

- **Public tool/schema:** breeding work order; `get_livestock_guide`; dry-off read.
- **Registration/availability:** `breedingReady` gate (`livestock-breeding.ts:48`).
- **Handler:** `advanceHerdGestation` (`:233`) calves at 283 d and applies `shouldDryOff(herd.lactationDay)` with default dry period → 305; tick separately uses `dairyDryOffDue` → 245.
- **Engine mutation:** breeding status, daysBred, lactationDay, dry period.
- **Scheduler/Night:** nightly reproduction via `advanceReproductionNight` (`advanced-reproduction.ts:214`) and tick.
- **Persisted state/invariants:** breeding/lactation state; `state/invariants.ts:104`.
- **Observation/alert:** dry-off due alert `observe-alerts.ts:1334`.
- **Ledger/NAV:** offspring add head/value; no cash post at breeding.
- **Exact symbols:** `BREEDING_WINDOWS` `livestock-breeding.ts:36/:37`; `dairyDryOffDue` `calibrated-livestock.ts:241`; `shouldDryOff` `dairy-operations.ts:539`; `DRY_OFF_LACTATION_DAY` `livestock-breeding.ts:10`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

283-d gestation fits 365 d (source arithmetic). Two dry-off authorities disagree (DC-01, Medium). Too-early delays first calving; too-late shortens next lactation (pass at source). Wood curve/RHA arithmetic live (pass).
