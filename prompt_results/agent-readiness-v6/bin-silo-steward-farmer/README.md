# 42 — Bin-and-silo steward farmer: audit result

**Overall verdict: Partially functional.**
**Technical support (separate): Partially supported — prep/aerate/Night-shrink/quality/sale paths are live and single-writer for grain, but move/transfer bypasses intake gates (H-42-1) and prep refresh is blocked within-year (M-42-3).**
**Economic viability (separate): Not established.** No runtime probe (hard constraint); repeated storage-cycle profitability cannot be claimed from source. README committed-artifact: scripted seeds 1–3 unprofitable.

Evidence: `source-verified` unless labelled. Prior IDs historical only: H-42-1 (caller-controlled aeration cost) and M-42-2 (heating shrink) re-verified fixed in source; M-42-3 persists transformed (see findings).

## Index
- 01-orientation.md — get_storage_status / get_infrastructure_status / get_bin_safety_status
- 02-preparation.md — manage_storage action=prep_bin
- 03-intake.md — store_grain + manage_storage action=move
- 04-holding.md — aerate + wet-holding clocks + heating
- 05-failure-interaction.md — inspect/repair infrastructure, failed-bin multiplier
- 06-quality-aging.md — advanceStoredCropQuality / grainGradeAfterAging / elevator disposition
- 07-profit.md — sell_spot / schedule+haul+settle_elevator / direct
- findings-and-fixes.md, verification.md

## Shared plumbing
Same registry/dispatcher trace (registry.ts#TOOL_REGISTRY:584, #providerVisibleTools:771, #availableToolsForState:745, dispatcher.ts#invokeTool:967, tool-validation.ts#validateToolArgs:106). Runtime not re-probed. Future probe: operator-chosen seed, single ruleset, standard opening, 365-day horizon.

## Gate summary
| Stage | Exposed | Reachable | Executed | Effective | Observable | Settled | Economical |
|---|---|---|---|---|---|---|---|
| 1 Orientation | Pass | Pass | Pass (read) | Pass | Pass | n/a | Not probed |
| 2 Preparation | Pass | Partial (no refresh) | Pass | Partial (year-only stamp) | Pass | Pass | Not probed |
| 3 Intake | Pass | Pass | Pass | **Fail (move bypass)** | Pass | Pass | Not probed |
| 4 Holding | Pass | Pass | Pass | Pass (fan banked, caller weather ignored) | Pass | Pass | Not probed |
| 5 Failure | Pass | Pass | Pass | Pass | Pass | Pass | Not probed |
| 6 Quality aging | Pass | Pass | Pass | Partial (root writer split) | Pass | Pass | Not probed |
| 7 Profit | Pass | Pass | Pass | Pass (source) | Pass | Pass | **Not established** |
