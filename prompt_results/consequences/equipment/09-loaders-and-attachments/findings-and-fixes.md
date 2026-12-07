# Findings and fixes

## Resolved since prior audit

No prior audit folder exists under `prompt_results/` for this prompt; nothing to resolve.

## F1 — Construct-defect, fire and spill chains not verified end-to-end (Low, scope note)

- Evidence class: **source-verified (symbols)** / **not re-probed**.
- Symbols exist: `rollMachineFireIgnition`, `settleMachineSpills` (`engine/machinery-system.ts`), `recordMachineSpill`/`cleanMachineSpill` (`engine/machinery.ts`), `constructAttachmentGate`/`loaderOverloadWearUpliftPct`/`loaderTipHazardPct` (`engine/application-constraints.ts:2021`, `:2063`, `:2081`).
- Why it matters: N4 (defective construct), N5 (storm), N6 (worker injury) and N9 (overload) are partly unconfirmed; no defect is asserted.
- Exact fix: add a fixed-seed probe and trace `applyInfrastructureConstruction` + fire/spill settlement.
- Positive regression: overload + wrong attachment → gate refuses or prices, one history record.
- Negative regression: correct attachment/load → no uplift, no tip hazard.
