# Verification — 40 IPM scout

Method: manual source trace only (read/glob/grep). No bash, tests, lint, typecheck, lat check, scripts, or providers were run (operator hard constraints). Runtime behaviour is **not re-probed**; no fixed-seed dispatcher probe is claimed. Seed/ruleset/scenario/horizon for any future probe: operator-chosen seed (not assumed 1), single ruleset, standard opening scenario, 365-day horizon.

## Dispatcher trace verified in source
TOOL_REGISTRY (registry.ts:584, duplicate-name throw :641) → providerVisibleTools (:771) → availableToolsForState (:745) → validateToolArgs (tool-validation.ts:106, normalizeToolArgKeys registry-types.ts:358) → invokeTool/invokeToolCore (dispatcher.ts:967/1051, idempotency+3-strike+rollback per lat tools.md) → handlers (field-work scout/spray, info-economy visit) → engine (scouting.ts, pests.ts, agronomy.ts, crop-operations.ts) → Night agronomy (createAgronomySystem) → observation (observe.ts#buildObservation, pests alerts) → ledger (ledger.ts#postLedgerEntry) → scoring/invariants (scoring.ts#scoreFarmRun, state/invariants.ts#assertStateInvariants).

## Symbol existence / caller checks (grep, source-verified)
- pestDegreeDayPressure: callers pests.ts:936 (pestAdvisoryPressure), field-work-advisory.ts:232 (forecast), observe-alerts.ts:1926. No settlement caller — H-40-1.
- diseaseInfectionPressure: caller crop-zones.ts:1632 (cropWeatherStress) + pests.ts:915. Conditional on candidate kind — circular for corn/soy.
- projectResistanceTrajectory: caller agronomy.ts:616 (prior-year seeding) only in engine grep.
- fieldMoaResistance: agronomy.ts:1603 Night, invariants.ts:645, observe-alerts.ts:2141, field-work-resistance.ts:31.
- createScoutingRecord/appendScoutingRecord: info-economy.ts:650-664 only (paid path).
- applySprayWorkOrder: crop-completion.ts:1646 ← applySprayWorkOrderCore crop-operations.ts:791.
- releaseBeneficials: field-work.ts:1639 tool + greenhouse.ts:147-182 alternate seam.

## Not verified
Runtime success of any path, schema parity test outcome, 365-day completion, profitability of threshold vs calendar vs no-treatment. Committed-artifact only: README reference NAVs (seeds 1–3 unprofitable) and CHANGELOG v6 trust-boundary notes — dated evidence, not proof today's source behaves identically.

## Verdict restated
Partially functional; Technical: Partially supported; Economic: Not established (not re-probed).
