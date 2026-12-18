# Stage 1 — Orientation

Question: do observation and market reads expose contract state, fee bands and claim evidence
requirements before the agent acts?

## What the design docs promise

- `lat.md/marketing-channels.md` ([[marketing-channels#Forward contracts and collections]]): forward
  offers, premiums, shortfall penalties, buyer-default risk, roll/cancel helpers that ignore
  out-of-band fee overrides, and `CONTRACT_FEE_BANDS` for HTA locks/rolls/shortfalls, basis,
  minimum-price and deferred-pay storage.
- `lat.md/compliance-trade.md` ([[compliance-trade#Compliance filings]] and
  [[compliance-trade#Perception schemas and observation]]): force-majeure evidence must be persisted
  and inspectable; absent evidence fails closed.
- `lat.md/events-markets.md` ([[events-markets#Contracts and futures]]): contract pricing variants,
  delivery windows, margin and settlement consequences are published, and `get_futures_curve` is the
  board read for futures.

## What actually exists

| Surface | Where | What it exposes |
|---|---|---|
| `get_contract_terms` | `src/farmbench/tools/registry/quotes.ts#getContractTerms` (722–776) | Every contract row plus `spotCents`, `offerCents`, the six-band `feeBands` menu, and a `claim` status (`NOT_FILED` / `EVIDENCE_MISSING` / `ACT_OF_GOD`). Per-contract `enablingTool: roll_forward_contract`, top-level `cancel_forward_contract`. **Works.** |
| `get_contract_settlement` | `src/farmbench/tools/registry/quotes.ts#getContractSettlement` (778–813) | Pricing variant, price, shrink/drying, shortfall, settlement, receivable, status. **Works.** |
| `get_force_majeure` | `src/farmbench/tools/registry/compliance.ts` (800–865) | Filed/zero/window ticks, inspector signoff, weather record, `granted`, `status`, `detail`, `appealTool: claim_force_majeure`. Caller tick/boolean args are echoed in `ignoredArgs`, never read. **Works.** |
| Observation saleable lots | `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (1248–1366) | Lot grade, grade discount rate, buyer-standing multiplier, net quote, moisture/mycotoxin risk, authoritative spot quote, `enablingTool: sell_spot`. **Works.** |
| Observation buyer standing | same (1767–1788) | Counterparty score/band/multipliers plus three fee bands (`hta_lock`, `hta_roll`, `hta_shortfall`). **Works when `state.reputation.counterparties` is non-empty**, which it is at opening (`src/farmbench/engine/scenario.ts:811`). |
| Observation contract slice | same (1902–1939), typed at `src/farmbench/engine/observe.ts:2460-2470` | `feeBands`, settlement receipts, default markers, blacklisted buyers, `appealEvidenceReady`. **Effectively hidden.** |

## Findings

### O1 [Medium] The observation contract slice is gated on a counter no writer increments

- **Where:** `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (1917–1921) tests
  `(marketPaths?.contracts ?? 0) > 0`. Every writer of `marketSalePaths` preserves the prior value:
  `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` (1111),
  `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` (976, 1394),
  `src/farmbench/tools/registry/market-channels.ts` (1104–1106, 1318–1320), and the sale writers.
  `marketSalePaths` is not created by the opening state (`src/farmbench/engine/scenario.ts` has no
  write). So `contracts` stays 0/undefined for an ordinary holder.
- **Why it matters:** after signing a forward, the agent's observation carries no contract rows and
  no fee-band/appeal-evidence slice until some unrelated default or appeal marker appears. `lat.md`
  [[finance#Final finance parity pass]] advertises the contract slice as the observation disclosure.
- **Evidence:** source-verified chain above; runtime-probed with `--seed 1`:
  `sign_marketing_contract` returned `OK` for `FWD-0-1-0001`, and a following `get_observation`
  contained no `"contracts":{...}` key.
- **Fix:** derive the gate from live state instead of the stale counter, e.g.
  `(state.market?.contracts?.length ?? 0) > 0 || defaultMarkers.length > 0 || appealEvidenceReady`,
  or increment `marketSalePaths.contracts` in `signForwardContract` and decrement on terminal
  status. Add open-contract rows (id, delivery day/slot, status, remaining quantity) with
  `enablingTool: get_contract_terms` so the agent can see a delivery clock in the briefing.

### O2 [Low] Observation shows fee bands partially and without the claim gate

- **Where:** the buyer-standing slice publishes only three of the six bands
  (`observe-views.ts:1770-1786`), and the contract slice publishes the other three but only when O1's
  gate is open.
- **Why:** a text-only agent cannot see the full fee menu or the force-majeure claim status from the
  briefing; it must know to call `get_contract_terms` / `get_force_majeure`.
- **Evidence:** source-verified.
- **Fix:** publish the full `contractFeeBandMenu()` and the claim status once in the buyer-standing
  slice (or in a dedicated marketing block) regardless of the contract counter.

## Verdict for the stage

Orientation is **partially ready**: dedicated contract reads expose everything an agent needs, but
the always-on observation that is supposed to summarize it is effectively dark, and the fee/claim
summary is split across two optional slices.
