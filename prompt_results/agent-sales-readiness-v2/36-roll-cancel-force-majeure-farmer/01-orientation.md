# 01 — Orientation

**Question:** do observation and market reads expose contract state, fee bands and claim evidence requirements?

## Verdict

**Partially — contract state and fee bands are exposed by reads, but the observation never shows open contracts and nothing names the force-majeure filing tool.**

## What works

- **Contract terms read exists.** `get_contract_terms` (`src/farmbench/tools/registry/quotes.ts:763`) returns each contract row with its live `spotCents`, `offerCents`, `feeBands`, and an `enablingTool: 'roll_forward_contract'`, plus a top-level `claim` status (`quotes.ts:794`). In the probe it returned every contract field plus the six published fee bands (`hta_lock` 3, `hta_roll` 4, `hta_shortfall` 12.5, `basis_lock` 1, `minimum_price_premium` 22.5, `minimum_price_service` 4) — `runtime-probed` (probe output `### 2a`).
- **Force-majeure gate read exists.** `get_force_majeure` (`src/farmbench/tools/registry/compliance.ts:814`) returns `granted`, `status`, `filed`, `zeroTicks`, `windowTicks`, `inspectorSignoff`, `weatherRecord`, `weatherRelief` and `appealTool: 'claim_force_majeure'` — `runtime-probed` (probe output `### 1`).
- **Fee bands are also exposed on two other reads.** `get_negotiation_status` (`src/farmbench/tools/registry/advanced-systems.ts:220`) returns `contractFeeBands`, and the budgeted sales observation (`src/farmbench/engine/observe-views.ts:2826`) publishes `slices.contracts.feeBands` once a contract event has been recorded.
- **Media/spot context is available.** `get_market_standing` (`src/farmbench/tools/registry/market-channels.ts:475`) reads defaults, blacklist and counterparty standing — `runtime-probed` (`code: OK`).

## What is broken or missing for an AI agent

1. **Open contracts are invisible in `get_observation`.** `Observation.contracts` is declared at `src/farmbench/engine/observe.ts:3596` but `buildObservation` never assigns it. After signing three forward contracts in the probe, `get_observation` returned `sales.contracts: null` and top-level `contracts: null`, with sales keys only `assetSales, elevator, gradeDiscountLadder, saleableLots` (`runtime-probed`, `### 2a0`). The `sales.contracts` slice in `observe-views.ts:2819` is gated on `marketSalePaths.contracts > 0 || defaultMarkers ... || appealEvidenceReady`, so it stays hidden until a contract has already settled.
2. **The force-majeure filing tool is not pointed to.** `get_force_majeure` advertises `appealTool: 'claim_force_majeure'` but never the prerequisite `file_force_majeure` (`compliance.ts:814`), and `get_contract_terms`'s `claim` object carries only `{granted, code, detail}` (`quotes.ts:794`). `file_force_majeure` appears in `src/` only at its own definition and one evidence hint (`market-channels.ts:333`), so an agent has to discover it from the tool list.
3. **The contract row's enablement is roll-only.** `get_contract_terms` sets `enablingTool: 'roll_forward_contract'` on every row and `enablingTool: 'cancel_forward_contract'` at the envelope level; neither `claim_force_majeure` nor `file_force_majeure` is named.

## How to fix

- **Populate the observation contract slice.** In `src/farmbench/engine/observe.ts#buildObservation`, add a `contracts` view built from `state.market.contracts` (id, buyer, cropId, quantity, priceCentsPerUnit, deliveryDay, status), and extend the gate in `observe-views.ts:2819` to include `(state.market?.contracts ?? []).some((c) => c.status === 'open')`.
- **Name the filing tool on the gate read.** Add `filingTool: 'file_force_majeure'` to the `get_force_majeure` payload (`compliance.ts:814`) and to the `claim` object returned by `get_contract_terms` (`quotes.ts:794`), and echo what evidence is missing (`weatherRecord`/`inspectorSignoff`) per contract.
- **List per-contract enabling tools.** In `get_contract_terms`, return an `enablingTools` array (`['roll_forward_contract', 'cancel_forward_contract', 'claim_force_majeure']`) rather than a single string.

## Evidence classes

- `runtime-probed`: probe `### 1`, `### 2a`, `### 2a0`.
- `source-verified`: `quotes.ts:763/794`, `compliance.ts:814`, `advanced-systems.ts:220`, `observe.ts:3596`, `observe-views.ts:2819/2826`, `market-channels.ts:475`, `market-channels.ts:333`.
- `documented`: `lat.md/marketing-channels.md` (fee bands, roll/cancel), `lat.md/compliance-trade.md` (evidence gates), `lat.md/events-markets.md` (contracts and events).
