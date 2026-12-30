# Stage 2 — Discovery and interaction

## Scope

Verify the agent can discover `input_supplier` through the relevant observation/status
tool and initiate the documented interaction (an input-supplier purchase) through a
public tool.

## Evidence matrix

| Step | Public tool / action | Phase | Availability predicate | Handler | Writes | Evidence |
|---|---|---|---|---|---|---|
| List suppliers / quotes | `get_input_market` (`src/farmbench/tools/registry/markets.ts:2530`) | `*` | registered, agent-admitted, no `available` predicate, no prerequisite domain | `inputMarketQuote` (`market-input-quote.ts:65`) per product | none (pure read) | `source-verified` |
| Discover standing | `get_reputation` (`src/farmbench/tools/registry/community.ts:428`, `phase: '*'`, `counterpartyId`/`counterparty_id`/`id` in schema fallback) | `*` | registered, no prerequisite | `getCounterpartyReputation` + `reputationBand` | none | `source-verified` |
| Place a purchase | `order_input` (`src/farmbench/tools/registry/inputs.ts:158`) | `M/A/E` | registered, no `available`/prerequisite gate, domain `inputs` | `placeInputOrder` (`input-market.ts:595`) | ledger posting, `scheduled` delivery, reputation delta, settlement marker | `source-verified` |
| Cancel a purchase | `cancel_input_order` (`src/farmbench/tools/registry/inputs.ts:492`) | `M/A/E` | registered, no gate | `cancelInputOrder` (`input-market.ts:395`) | ledger refund, `scheduled` removal, notice, −1 standing, cancel marker | `source-verified` |
| Negotiation route (aux) | `open_negotiation` (`src/farmbench/tools/registry/advanced-systems.ts:394`) | `*` | `neg-supplier-standard` profile exists in `catalog/data/negotiation/profiles.json` | `createNegotiationSession` | `state.negotiation.sessions` | `source-verified` |

Schema/registration checks:

- Exactly one registration per tool name (`order_input`, `cancel_input_order`,
  `get_input_market`, `get_reputation`): 0 duplicate names.
- `order_input`'s closed schema comes from `schemaWithExtraArgs('order_input', 'inputs', ...)`
  and admits `product`, `qty`, `quantity`, `supplier`, `supplier_id`,
  `supplierStockUnits`, `supplierStock`.
- The handler reads `supplier`/`supplier_id`, validates the product (`UNKNOWN_ID`) and the
  supplier (`ORDER` path returns `UNKNOWN_ID` with `{supplierId}` if the id is not a catalog
  policy).
- Discovery is state-derived, not caller-forged: `get_input_market` publishes
  `supplierId`, `supplierStandingPriceMultiplier` and `delivery` per quote;
  `get_reputation` with `counterpartyId: 'input_supplier:<id>'` (or the seeded
  `input_supplier`) returns the stored record. `buildObservation` publishes the full
  `reputation` array including `input_supplier`.

## Findings in this stage

- **NEG-01 (Medium)** — a supplier negotiation can be opened (`neg-supplier-standard`,
  `subjectKind: 'input'`) and offers exchanged, but no public tool settles a negotiated
  input price; `settle_negotiated_sale` is output-only and `order_input` does not read
  `state.negotiation.sessions`. The supplier negotiation route is therefore a dead end
  for the documented purchase interaction. See `findings-and-fixes.md`.

## Verdict

**Pass for the primary purchase route** (`get_input_market` → `order_input` →
`cancel_input_order`, plus `get_reputation`) — discoverable and reachable without hidden
state. Supplementary supplier negotiation is reachable but not consumable (NEG-01).
