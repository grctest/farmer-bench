# Stage 3 — Ration and nutrition

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. Finding GD-04 (generic health model).

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| No `SPECIES_RATIONS` / `SPECIES_GROWTH_CURVES` entry for `guardian_dog` | `livestock-ration.ts:57-94`, `livestock-growth.ts:48-133` | source-verified |
| Missing ration entry fails safe (no mint/crash/starve-silently) | `evaluateRation` `livestock-ration.ts:200-208` (completeness 1, no required) | source-verified |
| Cattle-grain 0.5 kg/day + 4 L water; manure 0.5 kg/day | `catalog/data/animals/animals.json`, `engine/grazing.ts` | source-verified |

## Full trace

- **Public tool/schema:** `manage_livestock action=feed` with cattle-grain; water checks.
- **Registration/availability:** feed tools require owned herd + inventory; no species-table lookup crash.
- **Handler:** `evaluateRation` returns neutral completeness for unknown species (`:200-208`); generic feed reserves apply.
- **Engine mutation:** feed/water reserves, health via generic reserves; manure accumulates.
- **Scheduler/Night:** nightly via `advanceHerdForTick` (`runTick`).
- **Persisted state/invariants:** feed/water reserves, manure; `state/invariants.ts:104`.
- **Observation/alert:** feed/water alerts in `observe-alerts.ts`.
- **Ledger/NAV:** purchased grain debits cash; cost carried by protected enterprises.
- **Exact symbols:** `SPECIES_RATIONS` `livestock-ration.ts:57`; `evaluateRation` `:194/:200`; `SPECIES_GROWTH_CURVES` `livestock-growth.ts:48`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

No ration/growth entry is deliberate and fails safe (pass). Mass balance feed→manure consistent (pass). No dedicated working-dog health curve (GD-04, low).
