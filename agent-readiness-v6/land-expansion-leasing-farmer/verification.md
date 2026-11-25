# Verification — land-and-capital expansion farmer

## Documents read

- `lat.md/land-water.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/machinery-labor.md`, `lat.md/scheduler.md`, `lat.md/enterprise-economics.md`, `lat.md/events-markets.md`, `lat.md/state-model.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`
- Root `README.md`, `CHANGELOG.md`, `agent-readiness-v6/README.md`
- `prompts/11-land-expansion-leasing-farmer.md` (full)

## Source modules read or symbol-inspected

`src/farmbench/tools/registry.ts`, `src/farmbench/tools/registry-types.ts`, `src/farmbench/runner/tool-validation.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/engine/parcel-transfers.ts`, `src/farmbench/engine/lease-engine.ts`, `src/farmbench/engine/leases.ts`, `src/farmbench/engine/credit.ts`, `src/farmbench/engine/finance.ts`, `src/farmbench/engine/lender.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/finance/lending-night.ts`, `src/farmbench/engine/finance/obligations-night.ts`, `src/farmbench/engine/finance/transfers-night.ts`, `src/farmbench/engine/water-rights.ts`, `src/farmbench/engine/tile-drainage.ts`, `src/farmbench/engine/infrastructure-assets.ts`, `src/farmbench/engine/equipment-acquisition.ts`, `src/farmbench/engine/contractor-capacity.ts`, `src/farmbench/engine/automation-assets.ts`, `src/farmbench/engine/automation.ts`, `src/farmbench/engine/power-system.ts`, `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/fsa.ts`, `src/farmbench/tools/registry/leases.ts`, `src/farmbench/tools/registry/land-auctions.ts`, `src/farmbench/tools/registry/infrastructure.ts`, `src/farmbench/tools/registry/operations.ts`.

All cited paths/symbols were verified to exist in the current tree.

## Evidence classes used

- **source-verified** for registry/handler/engine/Night/NAV traces.
- **committed-artifact** for current `lat.md/` docs and root `README.md`/`CHANGELOG.md`.
- No **runtime-probed** evidence. No tests, check chain, CLI commands, scripts, runtime probes, or live providers were run.

## Caveat

Source snapshot only. A parallel A1–A16 remediation stream may have edited source after this audit; no change was assumed landed and no source was edited here.

## Unresolved checks

- Dispatcher reachability and provider schema visibility for every named tool.
- Fixed-seed 365-day expansion, bankruptcy/covenant/recovery behavior, second-cycle economics, and terminal invariants.
- Whether concurrent remediation altered the NAV assembly or any cited symbol owner.
