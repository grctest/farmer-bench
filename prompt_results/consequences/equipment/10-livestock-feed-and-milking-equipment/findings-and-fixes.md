# Findings and fixes

## Resolved since prior audit

No prior audit folder exists under `prompt_results/` for this prompt; nothing to resolve.

## F1 — Dairy bootstrap and milking-window chains not verified end-to-end (Low, scope note)

- Evidence class: **source-verified (symbols)** / **not re-probed**.
- Symbols exist: `dairyBootstrapPath` (`src/farmbench/engine/dairy-operations.ts:71`), `tankCoolingOk` (`:175`), `servicedCoolerCapacityCPerTick` (`:283`), `feedHazardFromCatalog` (`engine/livestock-ration.ts:367`), `rationSwitchPenalty` (`:460`). The opening herd is `layer` and the three machines are absent from the opening fleet (`engine/scenario.ts:228-242`, catalog `equipment.json:918/945/973`).
- Why it matters: N1–N3 and N9 depend on acquisition + bootstrap + a milking workflow that this audit did not trace line-by-line; no defect is asserted.
- Exact fix: run a fixed-seed probe that bootstraps dairy, buys the three assets, forces a cooling lapse, and asserts `tankDumpNotice` + one dump post.
- Positive regression: serviced cooler holds safe temperature → no dump.
- Negative regression: repeat repair claim → `REPAIR_ALREADY_PENDING`, no double charge.
