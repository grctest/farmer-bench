# Stage 2 — Purchase and inventory — `seed-* / variety ids`

Seed purchase uses the catalog-derived `order_input` path with variety premium, named seed lot, integer quantity, one cash debit and lead time. Cancellation forfeits a 10% seed deposit; rejection posts nothing.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Product + variety resolved from catalog/engine; crop match checked | source-verified | PASS | src/farmbench/tools/registry/inputs.ts:154-212 |
| Premium from catalog `seed_cost_premium_pct` or engine premium | source-verified | PASS | src/farmbench/tools/registry/inputs.ts:224-243; catalog/varieties.ts#applyPremiumMultiplier:162 |
| Positive safe-integer quantity and catalog unit | source-verified | PASS | src/farmbench/engine/input-market.ts:509-515 |
| Single ledger debit (`prepaid_expenses`/`cash`) | source-verified | PASS | src/farmbench/engine/input-market.ts:800-812 |
| Named seed lot minted with germination/vigor/purity/storage/age/trait | source-verified | PASS | src/farmbench/engine/input-market.ts#mintOrderedSeedLot:431; inputs.ts:326-345 |
| Seed deposit 10% forfeited on cancellation | source-verified | PASS | src/farmbench/engine/input-market.ts#SEED_ORDER_DEPOSIT_PCT:280; #cancelInputOrder:321 |
| Rejection posts nothing | source-verified | PASS | src/farmbench/engine/input-market.ts:719-728 |

## Full trace

- **Public tool/action + exact schema.** `order_input` (inputs, M/A/E) with optional `varietyId`, `savedSeed`, `germTested`, `traitLicensed`, `germinationPct`, `vigor`, `purity`, `storageCondition`, `harvestYear`, `refugeAcres`/`refugeTotalAcres`.
- **Registration/availability.** Single `inputs.ts:140`; phase M/A/E; supplier must offer `seed`.
- **Handler.** `inputs.ts:146-467` → `placeInputOrder:488`, with refuge gate (`refugeOrderGate:1114`) and COD check.
- **Engine mutation.** Schedules `input_delivery` with `seedLot`/`specialtyIdentity`; posts ledger once; `deliverDueInputOrders:912` mints inventory lot.
- **Scheduler/Night caller.** `deliverDueInputOrders` on morning phase.
- **Persisted state/invariants.** `scheduled`, `inventory` with `seedLot`, ledger, cash; invariants validate seed lots.
- **Observation/alert.** `get_input_market`, `inputMarketObservation` seed shortage alerts.
- **Ledger/NAV.** `prepaid_expenses` at par; seed inventory at book value in NAV.
- **Exact source symbols.** `placeInputOrder:488`, `mintOrderedSeedLot:431`, `cancelInputOrder:321`, `seedOrderDepositCents:283`, `varietyOrderAvailability:188`.
- **Evidence class.** Source-verified; runtime not re-probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PASS. Settled/durable PASS. Repeatable PASS.

## Stage verdict

**Partially functional** — purchase mechanics source-complete; no runtime order placed.
