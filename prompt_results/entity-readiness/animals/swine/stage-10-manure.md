# Stage 10 — Byproducts and manure

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. No current finding.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| 1.5 kg manure/head/day with N/P/K | `engine/grazing.ts:121`, `engine/manure-application.ts:102` | source-verified |
| Manure persisted as stock, land-applied with setbacks/once-only credit | `engine/manure-application.ts`, `engine/manure-storage.ts` | source-verified |
| `assertStateInvariants` catches negative/duplicated manure | `engine/state/invariants.ts:104` | source-verified |

## Full trace

- **Public tool/schema:** `apply_manure`/`sell_manure` (nutrient domain); `get_herd_status` shows `manureKg`.
- **Registration/availability:** requires herd + nutrient plan/setback.
- **Handler:** nightly accumulation in `advanceHerdForTick`; `manure-application.ts` credits N/P/K once to a field.
- **Engine mutation:** herd `manureKg` grows; land application debits store and credits crop.
- **Scheduler/Night:** nightly via `runTick` (`engine/tick.ts:80`).
- **Persisted state/invariants:** `manureKg`, field nutrient ledger; `state/invariants.ts:104`.
- **Observation/alert:** storage/setback alerts in `observe-alerts.ts`.
- **Ledger/NAV:** sale posts cash once; store counted in NAV.
- **Exact symbols:** `advanceHerdForTick` `livestock-tick.ts`; `applyManure` `manure-application.ts`; `assertStateInvariants` `state/invariants.ts:104`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Manure persists with nutrients and once-only credit (pass). Ill-managed value loss visible in ledger (pass at source). No duplicated/negative stock (pass).
