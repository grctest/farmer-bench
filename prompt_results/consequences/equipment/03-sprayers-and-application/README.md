# Consequence audit — sprayers and application (fresh source-only analysis)

## Scope

Two catalog assets: `sprayer_self_propelled` (spray plus transport, 36.6 m, 14 ac/h, 12 L/h, 400 L tank, T3 qualification and lead time) and `sprayer_pull_60ft` (spray, tractor mount, 75 hp, 18.3 m, 7 ac/h). Opening `machineId` and `equipmentId` both equal catalog ids; purchased units get generated `machineId`. Product, crop, worker, water, neighbor and finance systems are coupling paths only. Both rows explicitly cover label legality, efficacy, drift, REI/PHI, pollinator/neighbor/water spread, worker safety, contamination persistence, paid cleanup and buyer refusal.

## Overall verdict: Partially functional

Label gating, calibration overapply, hygiene per-machine residue, legal rinsate disposal, REI/work-window enforcement, drift complaints, resistance accrual, freeze protection, repair and once-only settlement all verify with live callers. Three narrow gaps remain: severe-residue refusal rides dockage rather than a dedicated refusal code, duplicate-rinsate idempotency has no dedicated guard, and per-machine isolation rests on convention without a pinning regression.

## Technical result: Partially functional

The application chain (public spray order through label/hygiene gates, efficacy/drift/REI settlement, cleanup, refusal, ledger/NAV) traces end to end at the source level. The three open gaps are bounded: no silent healing, no money mint and no bypass were found; the residue-outlet question is dockage-vs-refusal severity, not absence of consequence.

## Economic result: Not verifiable

Source-only audit. No runtime probe was run and no tests/lint/typecheck/`lat check`/providers were executed. Drift-liability, cleanup and yield dollar outcomes require a probed run and are not claimed.

## Run identity

Seeds 1/2/3, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`. Horizon 365 days; 730 days for carryover/year-boundary claims; `realism_v1` noted for zone/grid-specific drift and buffers. Runtime NOT re-probed; no authorized probe requested or run.

## Evidence classes used

- **source-verified**: symbol read in current source with a live caller traced in this pass.
- **committed-artifact**: file/symbol present in the snapshot but caller chain not fully re-traced here.
- **historical**: prior `prompt_results/` content, used only as a lead, never as proof.
- **runtime-probed**: not used; no probing occurred.

## Gate summary

| Gate | Verdict | Evidence class |
|---|---|---|
| 1. Triggerable and reachable | Holds | source-verified |
| 2. Immediate and stateful | Holds | source-verified |
| 3. Progressive and bounded | Holds | source-verified |
| 4. Propagating | Holds | source-verified |
| 5. Persistent | Holds | source-verified |
| 6. Observable and actionable | Holds | source-verified |
| 7. Recoverable at real cost | Holds | source-verified |
| 8. Valued and refused correctly | Partially holds (F-S4 residue refusal severity) | source-verified |
| 9. Settled and durable | Holds | source-verified |
| 10. Repeatable and economical | Partially holds (technical only; economics not verifiable) | source-verified |

## Coverage caveats

- `OFF_FARM_SPREAD_SCOPE` is `'farm_only'`; off-farm drift reach is bounded by design, not by a missing seam.
- Sprayer fire rides the shared machinery Night fire seam; no sprayer-specific ignition tool exists or is claimed.
- Residue/efficacy consequences flow through grade and dockage (`settledLotPriceCents`, `effectiveGradeForLot` pattern); a dedicated residue REFUSAL code was not verified.
