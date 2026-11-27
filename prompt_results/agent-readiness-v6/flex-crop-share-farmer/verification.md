# Verification — flex and crop-share lease farmer (v6)

## Docs read

`lat.md/land-water.md`, `lat.md/livestock-systems.md`, `lat.md/community-welfare.md`, `lat.md/information-programs.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/enterprise-economics.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`; root `README.md` and `CHANGELOG.md`.

## Source modules read

`src/farmbench/tools/registry.ts`, `src/farmbench/runner/dispatcher.ts` (symbol verification), `src/farmbench/tools/registry/leases.ts`, `src/farmbench/tools/registry/land-auctions.ts`, `src/farmbench/tools/registry/finance.ts`, `src/farmbench/engine/lease-engine.ts`, `src/farmbench/engine/leases.ts`, `src/farmbench/engine/lease-shared.ts`, `src/farmbench/engine/parcel-transfers.ts`, `src/farmbench/engine/programs.ts`, `src/farmbench/engine/finance/obligations-night.ts`, `src/farmbench/engine/finance/lending-night.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/calibrated-finance.ts`, `src/farmbench/core/ids.ts`.

## Evidence classes used

**source-verified** for all findings. `docs/reference/scripted-year-baseline.json` was read as a **committed-artifact** and not used as runtime proof. `agent-readiness-v4/flex-crop-share-farmer/` was read after source analysis as a **historical** lead only.

## Not run

No `bun test`, full check chain, CLI command, script, runtime probe, dispatcher invocation, or live provider was run. No `lat check` was run as part of the audit.

## Caveats and unresolved checks

A parallel session is editing source under a consolidated A1–A16 plan; this is a working-tree snapshot with pending fixes treated as absent unless visible. Unresolved: runtime exploitation of the caller-trusted settlement, whether auction fee derivation is fully state-bound, whether the blank-parcel-id residual is material, and persona profitability after the fixes. The required `lat check` validation returned `Check failed` without detail; this audit modified no `lat.md/` file, so the failure is attributed to the concurrent source-editing stream or pre-existing graph state and remains unresolved here.
