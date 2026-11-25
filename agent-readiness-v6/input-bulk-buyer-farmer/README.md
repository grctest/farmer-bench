# Input bulk-buyer farmer — agent readiness v6

## Overall verdict: Partially functional

Fuel and input purchases share a catalog/macro/shock-aware quote, bulk tiers, yard capacity and delivery scheduling; the payable wall and low-reserve readout are live. The persona's core claim — that buy-low timing pays — is not supported in the default ruleset because supply shocks are `realism_v1`-only and no inventory carrying cost exists; chemical/fuel suppliers also lack bulk tiers. Source-only audit; no runtime success is claimed.

- **Technical support:** Partially functional — refuel and `order_input` settle real cash and inventory, but shock exposure and bulk arbitrage are incomplete.
- **Economic viability:** Not verifiable — no purchase-timing counterfactual; committed reference seed 1 is unprofitable.

## Scope

Persona: a procurement timer buying fuel, fertilizer and chemicals in bulk within stock caps, keeping tank/sheds full through shocks. Out of scope: application rates, seed genetics, machinery maintenance, marketing, household life. Horizon: 365 days, four phases.

## Method and evidence

Prompt read in full; non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, and current `src/` registry, fallback schema, dispatcher, fuel/input engines, supply shocks, finance/credit, observation and invariants were traced. Prior `agent-readiness-v4` findings were consulted only after current-source analysis as leads. No tests, check chain, CLI, scripts, probes or providers were run.

Labels: **source-verified**, **committed-artifact**, **historical**. No **runtime-probed** claim.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 |
| Medium | 3 |
| Low | 1 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Macro pricing | Partially functional | [stage-2-macro-pricing.md](stage-2-macro-pricing.md) |
| 3 Bulk fuel | Partially functional | [stage-3-bulk-fuel.md](stage-3-bulk-fuel.md) |
| 4 Bulk inputs | Partially functional | [stage-4-bulk-inputs.md](stage-4-bulk-inputs.md) |
| 5 Shocks | Not functional | [stage-5-shocks.md](stage-5-shocks.md) |
| 6 Cash interplay | Partially functional | [stage-6-cash-interplay.md](stage-6-cash-interplay.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **IB-01 (High):** `catalogSystemOptions` creates `supplyShocks` only under `realism_v1`; default standard runs see no fuel/fertilizer shock.
- **IB-02 (High):** no inventory carrying cost exists; holding bulk stock is free except for the terminal liquidation haircut.
- **IB-03 (Medium):** `chemical_dealer` and `fuel_terminal` suppliers have no `bulk_discounts`; only `coop_standard` does.
- **IB-04 (Medium):** the energy leg of `MACRO_COUPLING_BETAS` is dead — neither `placeInputOrder` nor `dieselQuoteCentsPerL` passes `energyMovePct`.
- **IB-05 (Medium):** `input_delivery` items are excluded from `PAYABLE_SCHEDULED_KINDS`, so prepaid bulk buys never appear on the payable wall.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
