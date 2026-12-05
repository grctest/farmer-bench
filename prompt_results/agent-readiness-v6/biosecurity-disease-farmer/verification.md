# Verification — biosecurity-disease farmer (53)

## Constraints honoured
No bash/tests/lint/typecheck/lat check/scripts/providers. Read/glob/grep/lat_locate/write only; writes only under `prompt_results/agent-readiness-v6/biosecurity-disease-farmer/`. Runtime not re-probed (no operator authorization); no runtime-success claims.

## Documents read
- Prompt 53 in full (83 lines, incl. BF-01/02/03 notes).
- Root `README.md`, `CHANGELOG.md`.
- Lat: `tool-catalog.md`, `tool-plumbing.md` in full; `livestock-systems.md` Disease/health + movement-adjacent sections read directly (lines 1–80+); `agent-readiness.md`/`remediation-state.md`/`code-quality-improvements.md` absent at top level (glob no-match; `lat_locate` no sections) — noted, not used as evidence. `plans/`/`deferred/` not read.

## Source traced (existence + live callers grep-verified)
- Registry/dispatcher spine as in 52 verification; livestock layered dispatch (`manageLivestock` → followups/husbandry/depth tables, `tool-plumbing` lat + code).
- `livestockSaleGate` callers across animal-care cull, livestock sell, sales product/processor, depth auction/processor-delivery, markets sell_product (grep line-verified; `send_to_processing` availability verified, receiver not line-traced exhaustively — declared in stage 5).
- `advanceHerdDisease` ← `advanceHerdForTick` (night only); `advancePredationNight` ← `createLaborSystem` (unconditional call, per-herd opt-in skip); `postEvasionFine` callers enumerated (2) — BF-B basis.
- `REPORTABLE_PATHOGENS/orderStandstill/depopulationPlan`, `issueMovementCertificate/certificateForHerd/appendHerdMovement`, `vaccinateHerd` both call paths, `predationIntroductionMultiplier` fold into tick.

## Evidence classification
All material claims source-verified; reference-profitability statements committed-artifact; BF-01/02/03 statuses re-derived (not taken from prompt notes). Nothing runtime-probed.

## Not verified
No outbreak incidence run, AF/FMD natural draw (none exists in source for non-HPAI reportables — stated as source finding), sale proceeds, or NAV magnitudes. Proposed regressions unrun. `lat check` not run per constraints.
