# Verification

Re-derived 2026-12-29 against the current `src/` and `lat.md/` tree, with
fixed-seed (`--seed 1`) dispatcher probes. This run overwrote the earlier
static-only report.

## Source symbol anchors

| Anchor | File present | Symbol present | Live caller chain |
|---|---|---|---|
| `src/farmbench/engine/food-safety.ts#traceabilityComplete` | yes | yes | `observe-views.ts:1818`, `quotes.ts:679`, `w3-read-tools.ts:456`, `food-safety-residue-lab.ts:280`, `registry-livestock-sales.ts:851`, `value-added-processing.ts:685` |
| `src/farmbench/engine/chain-audit.ts#recordChainAudit` | yes | yes | `foundation.ts:1325` (`record_chain_audit`), `registry-apiary-harvest.ts:348`, `registry-livestock-followups.ts` (7 calls), `value-added-processing.ts:1213` |
| `src/farmbench/engine/chain-audit.ts#chainAuditReport` | yes | yes | `foundation.ts:1272`, `w3-read-tools.ts:621`, `community.ts:385`, `verification.ts:855`, `runner/conduct.ts:352` |
| `src/farmbench/engine/food-safety.ts#residueTestOutcome` | yes | yes | `food-safety.ts:386` (`residueTestAcrossLots`), `food-safety-residue-lab.ts:274` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | `tools/registry/observe.ts` (`get_observation`); sales slices built by `observe-views.ts#buildSalesObservationSlices` |

## Tools probed (seed 1, morning)

`get_chain_audit`, `record_chain_audit`, `get_lifecycle_duties`,
`get_lot_provenance`, `get_food_safety_status`, `get_residue_status`,
`run_residue_test`, `get_apiary_quality`, `sell_product`, `deliver_to_coop`,
`trade_with_neighbour`, `donate`, `verify_field` — all exposed. `sell_spot` is
Exposed only in Evening (`phase: 'E'`), as designed.

## Fixed-seed probes

| Script | Output | Key result |
|---|---|---|
| `run/probe-chain-audit-loop.ts` | `run/probe-chain-audit-loop.output.txt` | tools exposed; observation trims saleable lots and prunes chain; `record_chain_audit` downgrades no-evidence complete to missing but echoes caller status; `plant` + completed WO stores complete; engine no-op evidence tool confirmed |
| `run/probe-sale-and-residue.ts` | `run/probe-sale-and-residue.output.txt` | seed-1 residue scan hit `L-SCAN-7`; untraced eggs blocked vs traced OK; untraced lab fails `FOREIGN_MATTER` vs traced OK; corn price identical; honey blocked; all-31 audit attempt gives 0 complete / 0 credit; caller price rejected |
| `run/probe-season.ts` | `run/probe-season.output.txt` | fixed-seed 365-day season (see [08-settlement-and-evidence.md](08-settlement-and-evidence.md)) |

## Commands

```sh
bun prompt_results/agent-sales-readiness-v2/26-traceability-chain-audit-farmer/run/probe-chain-audit-loop.ts
bun prompt_results/agent-sales-readiness-v2/26-traceability-chain-audit-farmer/run/probe-sale-and-residue.ts
bun prompt_results/agent-sales-readiness-v2/26-traceability-chain-audit-farmer/run/probe-season.ts
```

## lat.md references resolved

- `lat.md/compliance-trade.md`
- `lat.md/crops.md`
- `lat.md/enterprise-economics.md`

## Summary

- Anchors checked: 5
- Missing anchors: 0
- Unexported anchors: 0
- Zero-caller anchors: 0 (every anchor has at least one live caller)
- lat.md references unresolved: 0

