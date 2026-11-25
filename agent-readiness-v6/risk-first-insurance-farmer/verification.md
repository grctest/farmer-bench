# Verification — risk-first / insurance-and-survival farmer

## Documents read

- `lat.md/information-programs.md`, `lat.md/events-markets.md`, `lat.md/weather.md`, `lat.md/runner-scripts.md`, `lat.md/enterprise-economics.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/compliance-trade.md`, `lat.md/environmental-systems.md`, `lat.md/error-model.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`
- Root `README.md`, `CHANGELOG.md`, `agent-readiness-v6/README.md`
- `prompts/16-risk-first-insurance-farmer.md` (full)

## Source modules read or symbol-inspected

`src/farmbench/tools/registry.ts`, `src/farmbench/tools/registry-types.ts`, `src/farmbench/runner/tool-validation.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/tools/tool-codes.ts`, `src/farmbench/tools/registry/insurance.ts`, `src/farmbench/tools/registry/disaster-aid.ts`, `src/farmbench/tools/registry/emergency-response.ts`, `src/farmbench/tools/registry/programs.ts`, `src/farmbench/tools/registry/finance.ts`, `src/farmbench/tools/registry/farm-security.ts`, `src/farmbench/engine/insurance-engine.ts`, `src/farmbench/engine/non-crop-insurance.ts`, `src/farmbench/engine/emergency-response.ts`, `src/farmbench/engine/disaster-aid.ts`, `src/farmbench/engine/programs.ts`, `src/farmbench/engine/finance/insurance-night.ts`, `src/farmbench/engine/finance/obligations-night.ts`, `src/farmbench/engine/finance/payroll-night.ts`, `src/farmbench/engine/finance/transfers-night.ts`, `src/farmbench/engine/finance/lending-night.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/finance-upkeep.ts`, `src/farmbench/engine/labour-compliance.ts`, `src/farmbench/engine/tax.ts`, `src/farmbench/engine/farm-security.ts`, `src/farmbench/engine/fsa.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/labor-system.ts`.

All cited paths/symbols were verified to exist in the current tree.

## Evidence classes used

- **source-verified** for registry/handler/engine/Night/ledger/NAV and caller-data-flow traces establishing the self-attested document gap.
- **committed-artifact** for current `lat.md/` docs and root `README.md`/`CHANGELOG.md`.
- No **runtime-probed** evidence. No tests, check chain, CLI commands, scripts, runtime probes, or live providers were run.

## Caveat

Source snapshot only. A parallel A1–A16 remediation stream may have edited source after this audit; no change was assumed landed and no source was edited here.

## Unresolved checks

- Dispatcher reachability for all insurance/program/emergency/finance tools and exported schema parity.
- Fixed-seed 365-day defensive run with denied/late claim and unmitigated incident, solvency outcome, and second cycle.
- Whether concurrent remediation added state-backed claim-document verification.
