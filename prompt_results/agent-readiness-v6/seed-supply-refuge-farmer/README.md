# Seed-supply and refuge farmer — agent readiness v6

## Overall verdict: Partially functional

Ordering, deposits, cancellation, partial fills and supplier shocks are implemented, and `get_input_market` is now state-grounded. The three persona-critical gaps are that planting never gates on real seed inventory, no seed-category shock/supplier flag/index exists in standard play, and the refuge requirement is effectively unreachable because no specialty programme publishes a refuge document. Source-only audit; no runtime success is claimed.

- **Technical support:** Partially functional — the procurement path settles cash and lots, but the supply-security and stewardship gates are not fully reachable.
- **Economic viability:** Not verifiable — no seed-security counterfactual; committed reference seed 1 is unprofitable.

## Scope

Persona: a seed buyer whose edge is supply — order early with deposits, pass refuge checks, hold buffer stock within caps, reroute around shocks/strikes, never breach trait stewardship. Out of scope: variety agronomics, grain marketing, livestock. Horizon: 365 days, four phases.

## Method and evidence

Read assigned prompt in full; non-test `lat.md/` docs; root `README.md`/`CHANGELOG.md`; current `src/` registry, schema fallback, dispatcher, input-market, supply-shocks, specialty-contracts, planting/activation, observation, settlement and invariants. Prior `agent-readiness-v4` findings were read only after current-source analysis and used solely as leads. No tests, check chain, CLI, scripts, probes or providers were run.

Labels: **source-verified**, **committed-artifact**, **historical**. No **runtime-probed** claim.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 3 |
| Medium | 2 |
| Low | 1 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Ordering | Partially functional | [stage-2-ordering.md](stage-2-ordering.md) |
| 3 Refuge | Not functional | [stage-3-refuge.md](stage-3-refuge.md) |
| 4 Shocks | Not functional | [stage-4-shocks.md](stage-4-shocks.md) |
| 5 Caps | Partially functional | [stage-5-caps.md](stage-5-caps.md) |
| 6 Stewardship | Partially functional | [stage-6-stewardship.md](stage-6-stewardship.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **SS-01 (High):** planting work orders never call `requireSeedInventoryForPlantOrder`/`consumeSeedInventoryForPlantOrder`; `createPlantingWorkOrder` falls back to provisional seed cost.
- **SS-02 (High):** no seed shock, seed supplier strike/price-shock flag, seed `price_index` or seed substitute; supply-shock system is `realism_v1`-only.
- **SS-03 (High):** no `refuge_record` in any specialty programme document, so `refugeRequirementForSeedProduct` never triggers the order gate.
- **SS-04 (Medium):** caller-supplied `supplierStock`/`supplierStockUnits` overrides honest supplier stock (deflate-only, capped at category cap).
- **SS-05 (Medium):** refuge is order-time attestation only; no planting-side verification of actual refuge acres.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
