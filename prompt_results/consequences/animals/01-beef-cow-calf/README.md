# Beef cow-calf consequence audit

**Overall verdict: Partially functional.** The source-verified chain from neglect/omission to persisted herd damage, sale refusal and ledger settlement exists and is wired through public tools. The gaps are in propagation fidelity (shared-water contact is not passed), observation of pre-death hunger tiers at herd detail, and two disposal-settlement defects, one of which was fixed since the prior audit.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (repeat `2`, `3` for determinism claims) |
| Ruleset | `standard` as requested; this repo now ships a single mode whose baseline is the former `realism_v1` physics (`docs/rulesets.md`, `README.md` §Rulesets) |
| Opening scenario | `buildStartingState`: one layer herd `H-001` (60 head); no beef herd is seeded (`src/farmbench/engine/scenario.ts#LIVESTOCK`) |
| Observability / detail | `full` / `herd` as requested; note `resolveRunConfig` resolves `individual` in the shipped single mode (`src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Perturbation | `baseline` |
| Difficulty / stance | `standard` / `pragmatist` |
| Horizon | 365 days (730 days for year-boundary carry-over) |
| Runtime | **Not re-probed** in this re-run. All claims are source-verified or committed-artifact unless labelled otherwise. |

## Evidence classes

- **source-verified** - read from the current source at the cited symbol.
- **committed-artifact** - read from committed docs/catalog (`lat.md/`, `animals.json`).
- **historical** - an earlier `prompt_results/` report, used only as a lead.
- **runtime-probed** - none in this re-run.

`survivorsAfterDays` is advisory and is never credited with a death or sale (`src/farmbench/engine/calibrated-livestock.ts#survivorsAfterDays`).

## Technical support result

Supported. `buy_livestock` creates a persisted beef herd with a generated `herd.id`, starter reserves and a purchase movement (`src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`); `advanceHerdForTick` runs feed/water sufficiency, condition drift, disease, dystocia, mortality and settlement every phase, with the Night-only branches doing the heavy work (`src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`). Every live and product outlet I traced funnels through `livestockSaleGate` (`src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`).

## Economic result

Not verifiable from source alone. Beef feed cost is 12 kg/head/day against a 150,000-cent purchase price and a state-derived cull value; whether a season is profitable depends on pasture share, weight gain and sale timing that require a runtime run. No runtime claim is made.

## Coverage caveats

- Only `lat.md/*.md` (excluding `tests/` and `.cache/`), root `README.md` and `CHANGELOG.md` were used as design evidence; `plans/` and `deferred/` were not used as current truth.
- `prompt_results/` prior text was read only as a historical lead.
- Some catalog weights for beef are `estimate`/`low` confidence (`src/farmbench/catalog/data/animals/animals.json`), so magnitudes are provisional by the project's own admission.
- No tests, lint, typecheck, `lat check` or providers were run.
