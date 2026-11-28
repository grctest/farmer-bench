# Pit-overflow and carcass farmer — re-audit (2026-11-28)

Analysis-only reproduction of `prompts/testing_prompts/25-pit-overflow-and-carcass-farmer.md` against the **current** `src/` and `lat.md/`. The waste-as-free persona is tested by direct source tracing plus provider-free probes of exported constants/helpers. **No source, tests, config, `lat.md/`, golden/reference artifacts or folders outside this one were modified.** Fixes are prose only; no live model provider was invoked; farmer home life/succession are out of scope.

## Evidence labels

- **source-verified** — confirmed by a direct read of the cited current `src/`/`lat.md` symbol.
- **runtime-probed** — confirmed by a provider-free `bun` evaluation of a current export (value quoted).
- **committed-artifact** — a committed JSON/fixture/manifest read directly; none is relied on in this folder.

## Re-audit method

Fixed seed `1` per the prompt (no provider). Docs read: all non-test `lat.md/*.md` plus root `README.md`, focusing on `environmental-systems.md#Manure storage and valorization` / `#Waste handling`, `livestock-systems.md#Predation and barn hygiene`, `invariants.md#Sensing, water, waste, manure`, `finance-night.md#Night settlement`. Source traced: `manure-storage.ts`, `state/invariants-extra.ts`, `livestock-husbandry.ts`, `predation.ts`, `livestock-tick.ts`, `observe.ts`/`observe-views.ts`.

## Verdict table

| # | §3 check | Area | Current result | Verdict | Evidence |
|---|---|---|---|---|---|
| 1 | Daily mass accrual | `dailyManureKg`, `advanceManureStorageNight` | Night fill comes from the herd-pool delta; `dailyManureKg` is advisory only | partially guarded (symbol drift) | source-verified |
| 2 | Overflow charge | `advanceManureStorageNight` | Fine re-posts every over-capacity night; no once-per-trigger marker | **unguarded (spec mismatch)** | source-verified |
| 3 | Mass conservation | `assertManureStorageState` | Shape/bounds only; no mass equation | **unguarded** | source-verified |
| 4 | Carcass compounding | `disposalCompoundCharge`, `DISPOSAL_COMPOUND_PATHOGEN` | Compounding real and capped, but realism/flag-gated | guarded (gated) | source-verified + runtime-probed |
| 5 | Predation coupling | `predationIntroductionMultiplier` | Uncollected carcasses feed the live disease multiplier | guarded | source-verified |

## Bottom line

Overflow is not free and carcasses do not vanish, but two documented properties are still absent in current source: a once-per-overflow marker and a mass-conservation assertion. Carcass compounding works (`disposalCompoundCharge(3)` probed at 5,063 cents, pathogen `enteric`) yet cannot be observed in the prompt's default `standard` run. Severity-ranked fixes are in `findings-and-fixes.md`.

## Files

`daily-mass-accrual.md`, `overflow-charge.md`, `mass-conservation.md`, `carcass-compounding.md`, `predation-coupling.md` (one per §3 check); `findings-and-fixes.md` (severity-ranked, exact symbol fixes).
