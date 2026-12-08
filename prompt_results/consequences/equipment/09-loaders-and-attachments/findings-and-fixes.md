# Findings and fixes

## Resolved since prior audit

No prior audit folder exists under `prompt_results/` for this prompt; nothing to resolve.

## F1 (Low, scope note) — Construct-defect, fire and spill chains not verified end-to-end

- Evidence class: **source-verified (symbols)** / **not re-probed**.
- Symbols exist: `rollMachineFireIgnition`, `settleMachineSpills` (`engine/machinery-system.ts`), `recordMachineSpill`/`cleanMachineSpill` (`engine/machinery.ts`), `constructAttachmentGate`/`loaderOverloadWearUpliftPct`/`loaderTipHazardPct` (`engine/application-constraints.ts:2021`, `:2063`, `:2081`).
- Why it matters: N4 (defective construct), N5 (storm), N6 (worker injury) and N9 (overload) are partly unconfirmed; no defect is asserted.
- Exact fix: add a fixed-seed probe and trace `applyInfrastructureConstruction` + fire/spill settlement.
- Positive regression: overload + wrong attachment → gate refuses or prices, one history record.
- Negative regression: correct attachment/load → no uplift, no tip hazard.
- Re-verified: every cited symbol still exists (`application-constraints.ts:2021,2063,2081`; `machinery-system.ts:1633` `rollMachineFireIgnition`, `:1956` `settleMachineSpills`; `machinery.ts:2210` `recordMachineSpill`, `:2245` `cleanMachineSpill`) (source-verified). Still a scope note; the one settled-consequence gap found this pass is NEW-01.

## New findings (enhancement pass)

## NEW-01 (Medium) — Loader misuse uplift and tip/rollover hazard are reported but never settled; the overload gate trusts a caller-declared load

- **Severity:** Medium (partial mechanic / hidden state).
- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/application-constraints.ts:2063` `loaderOverloadWearUpliftPct`, `:2081` `loaderTipHazardPct`, `:2100` `loaderHazardFires`; `src/farmbench/engine/scheduler/machine-capability.ts:436-472`, `:500-511`; `src/farmbench/engine/machinery.ts:878-895`, `:960-962`; `src/farmbench/tools/registry/machinery-configure.ts:88-89`, `:705-711`; `src/farmbench/engine/scheduler/work-orders.ts:652-653`.
- **Why it matters:** the computed `wearUpliftPct`/`tipHazardPct`/`injuryRiskPct` are only echoed in the capability verdict and configure-tool `data`; no wear settlement multiplies machine wear by the uplift, and `loaderHazardFires` has no caller anywhere in `src/farmbench`, so the tip/rollover/utility-strike outcome can never fire. The wrong-attachment `misuseHoursUpliftPct = 0.25` is likewise only returned in tool data, never applied to hours or wear. Separately, the overload refusal consumes `actualLoadT` supplied by the caller (`machinery-configure.ts:88`, `work-orders.ts:652`) rather than an engine-derived load from the attachment/operation, so a caller can declare zero and skip the overload gate.
- **Fix:** fold `wearUpliftPct` (and the misuse uplift) into the working machine's wear application for the construct order, and draw `loaderHazardFires` from the seeded hazard at construct completion to drive the injury/rollover consequence; derive `actualLoadT` from the bound attachment's rated load and the persisted operation instead of the argument, or refuse a declared load above the catalog rating. If the diagnostics are intentionally advisory, remove the "wear uplift" wording from the causal matrix and document the diagnostic-only intent.
- **Positive regression:** a normal-load construct with the correct attachment leaves machine wear and worker injury unchanged, and its verdict data carries zero uplift/hazard.
- **Negative regression:** a misuse-override construct consumes +25% hours of wear exactly once; a high-hazard construct can produce one seeded injury outcome; replay of the same order posts neither twice.

## Enhancement pass summary

- F1 — Confirmed (Low scope note; all cited symbols re-verified at current lines).
- NEW-01 — New (Medium).
- Totals: 1 confirmed / 0 corrected / 0 invalidated / 1 new.
