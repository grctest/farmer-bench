# Consequence audit — cover mix (`cover_mix`)

Source-first audit of the ecological-service, weed-seedbank and soil-legacy consequences of `cover_mix`: late seeding, poor seedbed, no termination, early/late termination, premature grazing, residue removal and attempted sale. Runtime behavior was **not re-probed** (no dispatcher probe was authorized); every claim below is **source-verified** unless labelled **historical**.

## Run identity

| Setting | Value |
|---|---|
| Seed / ruleset | `1` / `standard` (repeat seeds `2`, `3` named where determinism matters) |
| Opening scenario / perturbation / difficulty | default opening / `baseline` / `standard` |
| Observability / livestock detail | `full` / `herd` |
| Stance / horizon | `pragmatist` / 365 days; 730 days for weed-seedbank and year-boundary legacy; `realism_v1` for zone/frost seams |

Evidence classes used: **source-verified** (read in current source), **committed-artifact** (catalog JSON / lat.md), **historical** (prior `prompt_results/`), **runtime-probed** (none in this run).

## Overall verdict

**Partially functional.** Technical support: the cover can be planted (`plant_intercrop`), grazed (`graze_cover_crop`) and terminated (`terminate_intercrop` / `terminate_cover` work order), the null-price sale guard refuses cash, and the whole-field termination path posts a biomass-scaled N credit, a 0.85 weed-seedbank suppression and the once-per-field-year 5,000¢/ac service credit. Economic result: the intercrop termination path banks a flat N credit regardless of biomass or prior grazing and posts no service credit, so the "real loop" is only complete on the whole-field path; late termination/seed set has no weed-escape consequence and the alerts carry no deadline or seed-set risk.

## Coverage caveats

- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` named by the prompt do not exist in this checkout; the current map used was `lat.md/crops.md`, `lat.md/flowers.md`, `lat.md/crop-operations.md`, `lat.md/tools.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` plus root `README.md`/`CHANGELOG.md`.
- Dynamic field ids and grazing record ids come from persisted state; none were invented.
- Prior `prompt_results/consequences/crops/cover-mix/` was replaced by this run; its findings are carried as **historical** leads in `findings-and-fixes.md`.
- Zone (`terminateZoneCover`) and whole-field (`applyCoverTermination`) paths were traced statically; no run was executed.
