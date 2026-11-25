# Verification — conservation-lease farmer (v6)

## Docs read

`lat.md/land-water.md`, `lat.md/crops.md`, `lat.md/enterprise-economics.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/community-welfare.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md`; root `README.md` and `CHANGELOG.md`.

## Source modules read

`src/farmbench/tools/registry.ts`, `src/farmbench/runner/dispatcher.ts` (symbol verification), `src/farmbench/tools/registry/land-enterprises.ts`, `src/farmbench/tools/registry/profit-levers.ts`, `src/farmbench/engine/land-enterprises.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/animal-enterprises.ts`, `src/farmbench/engine/profit-opportunities.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/state/invariants-extra.ts`, `src/farmbench/engine/state/foundation-seams.ts`, `src/farmbench/engine/state/field-state.ts`.

## Evidence classes used

**source-verified** for all findings. `docs/reference/scripted-year-baseline.json` was read as a **committed-artifact** and is not used as proof of current runtime behavior. `agent-readiness-v4/conservation-lease-farmer/` was read after source analysis as a **historical** lead only; its probe results were not adopted.

## Not run

No `bun test`, full check chain, CLI command, script, runtime probe, dispatcher invocation, or live provider was run. No `lat check` was run as part of the audit.

## Caveats and unresolved checks

A parallel session is editing source under a consolidated A1–A16 plan; this is a working-tree snapshot and pending fixes were treated as absent unless visible in cited lines. Unresolved: runtime success of each stage, executed payment-versus-crop contribution comparison, cross-year expiry/re-enrollment under an executed season, and whether partial-acre whole-field semantics are intended product behavior. The required `lat check` validation returned `Check failed` without detail; this audit modified no `lat.md/` file, so the failure is attributed to the concurrent source-editing stream or pre-existing graph state and remains unresolved here.
