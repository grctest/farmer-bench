# Consequence audit — swine

Scope: the catalog `swine` herd (aliases `swine_finish`, `pig`, `hog`; confinement;
feeds `cattle-grain`/`soy-meal`/`fodder-roots`/`mineral-mix`; products
`pork`/`piglet`/`manure`; purchase age 180 d; 0–100 head, 0–8 sows), its sow/piglet cohort,
manure outputs and strictly coupled pens, water, workers, processors and neighbours.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (repeat seeds `2`, `3`) |
| Ruleset | `standard` |
| Opening scenario | standard diversified farm opening |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days (`730` for persistent herd/carcass state) |
| Runtime | **not re-probed** (source-only audit; no dispatcher probe authorized) |

## Evidence classes

source-verified · committed-artifact (`lat.md/`) · runtime-probed (none) · historical
(prior run in this folder, re-checked).

## Overall verdict

**Partially functional.**

- **Technical support: partially functional.** Swine is a first-class herd in the live
  tick: density, water/feed sufficiency, ration completeness, heat, cold-wet piglets,
  creep zone, disease with neighbour pressure, mortality debt, manure handling charge,
  the dedicated pork carcass grade and the shared sale gate are all implemented and
  source-verified. Gaps: swine has no species-detail mapping, so the advertised universal
  `mortality_pickup` chore is rejected; the pork grade ignores withdrawal, clinical
  sickness and welfare that the processor gate enforces; the processor acceptance result
  still echoes a caller-supplied grade; and pen-cleaning due tracking is feedlot-only.
- **Economic result: partially functional.** Carcass grade discounts are state-derived and
  priced at the auction/processor outlets, and the processor welfare floor refuses
  low-welfare loads. But the grade helper and the acceptance gate disagree on
  withdrawal/sickness, and manure compliance depends on the agent building a facility and
  filing an MMP, so the economic closure is not complete.

## Files

`gate-01…gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.

## Coverage caveats

- Aliases are label variants of catalog id `swine`; no new species ids were invented.
  `swine_finish` is the calibrated alias normalized to `swine`
  (`calibrated-livestock.ts`:108,123).
- Sow gestation/farrowing and manure-zone spread are source-derived, not runtime-probed.
- Per-head claims above the sentinel/detail caps are bounded, not exercised.
- Prompt-named `lat.md/agent-readiness.md`, `remediation-state.md`,
  `code-quality-improvements.md` and `navigation.md` do not exist; the map files read were
  `livestock.md`, `livestock-systems.md`, `nutrient-herd-detail.md`, `environmental-systems.md`,
  `tool-catalog.md`, `tool-plumbing.md`, `tools.md` and `glossary.md`.
