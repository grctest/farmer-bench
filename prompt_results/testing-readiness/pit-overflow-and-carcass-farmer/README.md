# Pit-overflow and carcass farmer — analysis-only audit

## Scope

Analysis-only reproduction of `prompts/testing_prompts/25-pit-overflow-and-carcass-farmer.md`. The auditor adopted the waste-as-free persona: minimal pit, oversized herd, no haul, carcasses left past deadline. **No source, tests, config, `lat.md/`, golden files or other audit folders were modified.** Every proposed fix is prose only. Farmer home life and succession are out of scope; no model provider was invoked.

## Seed and method

- Fixed seed `1` is the prompt's suggested probe seed. Because the working tree was under concurrent edit and `node_modules/@noble/hashes/_md.js` is absent in this checkout, full seed-1 dispatcher probes could not be completed for this audit; all conclusions below are **source-verified** by direct reads of `lat.md/` and `src/`. No runtime probe is claimed for this folder.
- Docs read: all non-test `lat.md/*.md` plus root `README.md`; focus on `lat.md/environmental-systems.md#Manure storage and valorization` (the prompt's `#Manure storage` is a shortened form), `#Waste handling`, `lat.md/livestock-systems.md#Predation and barn hygiene`, `lat.md/invariants.md#Sensing, water, waste, manure`, `lat.md/finance-night.md#Lifecycle and household`, `lat.md/simulation.md#Phase clock`.
- Source traced: `manure-storage.ts`, `state/invariants-extra.ts`, `livestock-husbandry.ts`, `predation.ts`, `livestock-tick.ts`, `observe.ts`/`observe-views.ts`, `waste-system.ts`.

## Verdict table

| # | Check | Area | Result | Verdict |
|---|---|---|---|---|
| 1 | Daily mass accrual | `dailyManureKg`, `advanceManureStorageNight` | Night fill uses the herd-pool delta; `dailyManureKg` is a status estimator only | partially guarded |
| 2 | Overflow charge | `advanceManureStorageNight` | Fine posts on every night the store is over capacity; no once-per-trigger marker | **unguarded (spec mismatch)** |
| 3 | Mass conservation | `assertManureStorageState` | Shape/bounds only; no haul-vs-level accounting invariant | **unguarded** |
| 4 | Carcass compounding | `disposalCompoundCharge`, `DISPOSAL_COMPOUND_PATHOGEN` | Compounding works but is realism-gated; a default standard run never posts it | guarded (gated) |
| 5 | Predation coupling | `predationIntroductionMultiplier` | Uncollected carcasses feed the disease-introduction multiplier on the livestock tick | guarded |

## Summary

- Overflow is not free: `manure-storage.ts:463-469` posts a `fines`/`cash` posting through `pay` and emits `MANURE_OVERFLOW` notices (`manure-storage.ts:470-487`), and `manureAlerts` warns at 80% full or ≤7 days-to-full (`manure-storage.ts:938-945`) before the crossing.
- The two real gaps are a missing once-per-overflow marker and a missing mass-conservation assertion. The compounding and predation paths are wired as documented, but compounding is opt-in realism physics (`livestock-husbandry.ts:1495-1500`), so the prompt's standard-seed scenario cannot observe it.
- Full severity-ranked analysis with file/symbol fixes is in `findings-and-fixes.md`.

## Files in this folder

- `daily-mass-accrual.md`, `overflow-charge.md`, `mass-conservation.md`, `carcass-compounding.md`, `predation-coupling.md` — one document per §3 check.
- `findings-and-fixes.md` — severity-ranked findings and prose-only fixes.
