# Stage 4 — Roll

`roll_forward_contract` must change contract state and debit the published carry fee from real cash, using the engine delivery-day quote rather than a caller price. Both hold in current source.

## What works

- The tool is registered and phase-agnostic: `roll_forward_contract` (`src/farmbench/tools/registry/advanced-systems.ts:885-1030`, `phase: '*'` at `:891`) is spread into `TOOL_REGISTRY` by `advancedSystemsToolEntries` (`src/farmbench/tools/registry.ts:184-186`). [[lat.md/tool-catalog#Tool catalog#Markets and logistics]]
- Preconditions are enforced: unknown contract (`advanced-systems.ts:898-903`), non-open status (`:904-910`), no positive reference price (`:911-919`) and nothing left to roll (`:920-930`) all reject without mutation.
- The new price is engine-derived: `marketPrice(market, marketCrop(contract.cropId))` at `:912`, written into the rolled contract as `priceCentsPerUnit: spotPriceCents` at `:992-998`; there is no caller price key in the handler. The tool description explicitly says "The new price is never caller-supplied" (`:893`).
- The fee is a real cash debit: `contractRollOutcome.feeCents` is posted as `marketing` debit / `cash` credit and `finance.cashCents` is recomputed from the ledger (`advanced-systems.ts:949-975,1000-1003`). Insufficient funds reject before any state change (`:950-956`).
- Delivery day is validated to 1..365 and the year index rolls over when the new day is earlier (`:976-991`). [[lat.md/marketing-channels#Marketing channels#Forward contracts and collections]]

## What is broken or missing for an AI agent

- Only the fee leaves cash: `priceDeltaCents` reported by the helper (`marketing-contracts.ts:1310-1316`) is not posted, so an agent cannot treat the returned `netCents` as realized cash.
- A caller `feeCentsPerUnit` within the published band changes the debit (`advanced-systems.ts:931-939` → `marketing-contracts.ts:1300-1305`) with no explicit "negotiated" notice beyond `ignoredFeeOverride` when out of band.
- No tool previews the roll fee before the mutation (see stage 2).

## How to fix

1. Post or explicitly relabel the spread; keep the fee posting authoritative.
2. Require an explicit negotiation flag for in-band fee overrides and echo `publishedFeeCentsPerUnit` vs `appliedFeeCentsPerUnit` (stage 3).
3. Add a dry-run/preview entry for the roll tool so an agent can quote before committing.

## Evidence

`advanced-systems.ts:885-1030` (definition, preconditions, quote, ledger posting, state update); `marketing-contracts.ts:1272-1321`; `registry.ts:184-186`; `tests/unit/w4-marketing.test.ts:99` (cancel coverage) and `tests/unit/engine/p0-contracts-integrity.test.ts:118` (roll helper). Source-verified; `--seed 1` probe aborted on EIO before dispatch. [[lat.md/marketing-channels#Marketing channels#Forward contracts and collections]]
