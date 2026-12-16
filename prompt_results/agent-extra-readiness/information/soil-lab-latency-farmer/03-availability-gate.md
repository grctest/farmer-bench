# Stage 3 — Availability gate

Question: does `soilTestResultAvailable` withhold the result until that day, and does it gate every credit consumer?

## What works

- `src/farmbench/engine/soil-test.ts#soilTestResultAvailable` compares absolute run days with `>=`, so the result appears on `availableAt` and not before (source-verified, lines 440–449).
- Consumers that gate on it (all source-verified): `settleSoilTestNitrateCredits` (line 542), `src/farmbench/tools/registry/observe.ts` (`get_soil_report` lines 760, 947, 1095), `src/farmbench/tools/registry/field-work.ts` (line 1267), `src/farmbench/tools/registry-work-orders.ts` (lines 1269, 1441), `src/farmbench/tools/registry-work-order-lime.ts` (line 358), `src/farmbench/tools/registry/observability.ts` (lines 547, 1273), `src/farmbench/tools/registry/observability-variable-rate.ts` (line 176) and `src/farmbench/tools/registry/w3-read-tools.ts` (line 300).
- The invariant `assertSoilTestRecord` rejects a settlement stamped before `availableAt` (lines ~665–700).

## What is broken or missing

- `soilTestNitrateCredit` itself does not check availability; it is an exported helper that trusts the caller. All current callers gate, but a future caller could credit early (F1).

## Evidence

- Source-verified: call sites above.
