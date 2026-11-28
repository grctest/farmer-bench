# Stage 7 — Profit — crops-only farmer

**Verdict: Not verifiable (runtime). Evidence: source-verified for wiring; committed-artifact for reference.**

Reconcile a fixed-seed crops-only rotation through seed, fertilizer, fuel, drying, freight, insurance/FSA and receivables to cash and NAV; repeat a second crop/season and verify terminal state.

## Evidence matrix

| Gate | Symbol | Current source | Evidence |
|---|---|---|---|
| Config | `engine/run-config.ts#resolveRunConfig` | `standard`/`realism_v1` paths; standard comparability preserved (`isCanonicalStandardConfig:322`) | source-verified |
| Tick | `engine/tick.ts#runTick` | canonical system order | source-verified |
| Ledger / NAV | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun` | balanced entries, inventory/liabilities included | source-verified |
| Invariants | `engine/state/invariants.ts#assertStateInvariants` | commit boundaries | source-verified |
| Observation | `engine/observe.ts#buildObservation` | alerts/opportunities with enabling tools | source-verified |
| Soil-test latency | `lat.md/crop-operations.md` vs `get_field_status` | 1–3 business days documented; no `resultDueDay` (CRO-05) | source-verified |
| Fixed-seed reference | `README.md:3` | mixed driver unprofitable seeds 1–3 | committed-artifact |

## Trace

- **Exposed / reachable / executed:** full crop loop wired through registered tools and canonical tick systems.
- **Effective / settled:** engine-derived yields, prices and quantities; one posting per sale; invariants hold.
- **Repeatable:** second rotation mechanically available; guard paths fail safely.
- **Economic:** no crops-only fixed-seed margin published; reference unprofitable. Persona profitability **not established** (CRO-01).
- **Planning gap:** soil-test result latency not a published deadline, so a rotation plan cannot schedule the lime recommendation (CRO-05).

## What works
Canonical tick, standard-ruleset comparability, reconciled ledger and NAV.

## What is broken or missing
CRO-01 (High) economics evidence; CRO-05 (Low) soil-test deadline disclosure.

## How to fix
With operator approval, run a seed-1 crops-only season and assert balanced ledger, terminal day 365 and positive NAV (runtime-probed). Add `resultDueDay` to soil-test rows and a named deadline in observation (CRO-05).
