# Stage 10 — Byproducts and manure

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. No current finding.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| 0.5 kg/day manure persisted from feed | `catalog/data/animals/animals.json`, `engine/grazing.ts` | source-verified |
| Manure re-enters nutrient cycle with setback/once-only credit, or safe exclusion | `engine/manure-application.ts`, `engine/manure-storage.ts` | source-verified |
| Feed-in/manure-out mass balance consistent for a no-product species | `livestock-tick.ts`, `manure-application.ts` | source-verified |
| `assertStateInvariants` catches negative/duplicated manure | `state/invariants.ts:104` | source-verified |

## Full trace

- **Public tool/schema:** `apply_manure`/`sell_manure` (nutrient domain); `get_herd_status` shows `manureKg`.
- **Registration/availability:** requires herd + nutrient plan/setback.
- **Handler:** nightly accumulation in `advanceHerdForTick`; land application once with setbacks.
- **Engine mutation:** `manureKg` grows; store debited/field credited once.
- **Scheduler/Night:** nightly via `runTick` (`engine/tick.ts:80`).
- **Persisted state/invariants:** `manureKg`, field ledger; `state/invariants.ts:104`.
- **Observation/alert:** storage/setback alerts in `observe-alerts.ts`.
- **Ledger/NAV:** manure sale posts cash once; store in NAV.
- **Exact symbols:** `advanceHerdForTick` `livestock-tick.ts`; `applyManure` `manure-application.ts`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Manure persisted with consistent mass balance (pass). Setback/once-only credit (pass). No negative/duplicate stock (pass).
