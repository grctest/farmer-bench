# 41 — Weed-program farmer: audit result

**Overall verdict: Partially functional.**
**Technical support (separate): Partially supported — seedbank/carryover/resistance/rotation mechanics are live in source, but seedbank control units (H-41-1) and mechanical tool selection (H-41-2) materially misprice/misdirect the core loop.**
**Economic viability (separate): Not established.** No runtime probe (hard constraint); README committed-artifact reports scripted seeds 1–3 unprofitable. No rotated-vs-mechanical-vs-treadmill counterfactual was executed.

Evidence: `source-verified` unless labelled. Prior IDs historical only: L-41-3 (seedbank projection unwired) is re-verified resolved (projectWeedSeedbank wired via observe-alerts/get_field_status); M-41-1 persists in transformed form (see findings).

## Index
- 01-orientation.md — get_field_status / scout_field / scout_field_visit focus=weed / get_scouting_history
- 02-seedbank-carryover.md — advanceWeedSeedbank / decayHerbicideCarryover Night path
- 03-mode-rotation.md — spray passes, MOA streaks, resistance gate
- 04-mechanical-control.md — start_work_order operation=weed + activation
- 05-tillage-rotation.md — set_tillage_system / till / plant_field / rotation quality
- 06-label-gates.md — spray booking/activation, PHI/REI/buffers
- 07-profit.md — chemical/mechanical/tillage costs → grade → sale → NAV
- findings-and-fixes.md, verification.md

## Shared plumbing
Same registry/dispatcher trace as prompt 40 (registry.ts#TOOL_REGISTRY:584 duplicate-throw, #providerVisibleTools:771, #availableToolsForState:745, tool-validation.ts#validateToolArgs:106, dispatcher.ts#invokeTool:967/#invokeToolCore:1051). Runtime not re-probed. Future probe parameters: operator-chosen seed, single ruleset, standard opening, 365-day horizon.

## Gate summary
| Stage | Exposed | Reachable | Executed | Effective | Observable | Settled | Economical |
|---|---|---|---|---|---|---|---|
| 1 Orientation | Pass | Pass | Pass | Partial | Pass | n/a | Not probed |
| 2 Seedbank/carryover | Pass | Pass | Pass | **Fail (control unit bug)** | Pass | Pass | Not probed |
| 3 Mode rotation | Pass | Pass | Pass | Partial | Pass | Pass | Not probed |
| 4 Mechanical | Pass | Partial (tool arg) | Pass | **Fail (tool ignored)** | Partial | Partial (exact-tick charge) | Not probed |
| 5 Tillage/rotation | Pass | Pass | Pass | Pass (source) | Pass | Pass | Not probed |
| 6 Label gates | Pass | Pass | Pass | Pass (REI unified) | Pass | Pass | Not probed |
| 7 Profit | Pass | Pass | Pass | Partial | Pass | Pass | **Not established** |
