# Verification — vertebrate-pest-farmer

Current-source snapshot produced without executing the benchmark. All citations re-checked against the current tree after the prior deliverable.

## Design / implementation-map documents read

`lat.md/precision-agronomy.md`, `crops.md`, `community-welfare.md`, `finance.md`, `tool-domains.md`, `tool-catalog.md`, `tool-plumbing.md`, `state-seams.md`, `invariants.md`, `simulation.md`, `scoring.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, root `README.md`, `CHANGELOG.md`. Test/`plans/`/`deferred/` docs excluded.

## Source modules read or symbol-verified

`tools/registry/wildlife.ts`, `tools/registry.ts`, `tools/input-schema-fallbacks.ts`, `tools/registry-types.ts`, `runner/tool-validation.ts`, `runner/dispatcher.ts`, `engine/wildlife.ts`, `engine/agronomy.ts`, `engine/community.ts`, `engine/observe.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/state/invariants-extra.ts`, `core/rng.ts`.

## Evidence classes used

**source-verified** for all wiring/symbol claims; **committed-artifact** for the reference lens baseline; **historical** for prior v6 leads. No claim is **runtime-probed**.

## No runtime work performed

No `bun test`, full check chain, CLI command, script, fixed-seed dispatcher probe, or live model provider was run.

## Re-verification results

- **M-62-1 open:** `recordWildlifeObservation` (lines 698-705) creates `field.wildlife`; `wildlifeFieldFactor` (line 437) returns 1 only when the seam is absent.
- **M-62-2 resolved:** `wildlifeTreatmentDecision` has no advisory-only flag; status publishes real payback/threshold/net benefit and install enforces payback via `WildlifeInstallOptions.requireEconomicPayback`.
- **Prior closed items remain closed:** `freshWildlifeObservation` and published control profiles present; `wildlifeAlerts` now carries `enablingTool`.

## Unresolved checks

- No fixed-seed 365-day persona run; economic viability unmeasured.
- Complaint/neighbour-standing settlement traced but not measured for this persona.
