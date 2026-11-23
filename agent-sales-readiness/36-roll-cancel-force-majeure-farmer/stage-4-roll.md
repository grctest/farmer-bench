# Stage 4 — Roll

`roll_forward_contract` is exposed, reachable and settles real state: it re-prices the open contract from the engine market quote, debits the roll fee to cash, moves the delivery day, and returns the captured spread. The roll is the cleanest part of the loop; its only material defect is the caller-overridable fee (F-02).

## What works

- Registration and phase: `rollForwardContractTool` is in `advancedSystemsToolEntries` (`src/farmbench/tools/registry/advanced-systems.ts:1715`) with `name: 'roll_forward_contract'`, `domain: 'markets'`, `phase: '*'` (`:861-864`). Dispatcher validation accepts `contractId`, `deliveryDay` and `feeCentsPerUnit` through the fallback key set (`src/farmbench/tools/input-schema-fallbacks.ts:231,289,368`). [[lat.md/tool-domains#Registry groups]]
- Guards are real: unknown contract → `UNKNOWN_CONTRACT`; non-`open` status → `PRECONDITION_FAILED`; no reference price → `VALIDATION_ERROR`; nothing left to deliver → `PRECONDITION_FAILED` (`advanced-systems.ts:874-903`).
- **Caller price is rejected.** The new price is `spotPriceCents = marketPrice(market, marketCrop(contract.cropId))` (`:884-885`), passed as `newPriceCentsPerUnit` (`:910`); there is no caller price argument. The rolled contract stores that engine price (`:965-971`).
- **The fee leaves cash.** When `outcome.feeCents > 0`, a `marketing`/`cash` ledger pair posts the fee and `cashCents` is recomputed via `accountBalanceCents` (`:920-948`); insufficient funds returns `INSUFFICIENT_FUNDS` without mutation (`:923-929`). The final state applies the new `ledger`, `finance.cashCents` and the re-priced contract (`:972-992`).
- Delivery-day validation (`1..365`, year rollover when the new day precedes today) is checked before any state is returned (`:949-964`); HTA contracts gain `htaPriced: true` so later settlement keeps the locked price (`:970`, consumed at `marketing-contracts.ts:675-683`).
- The tool's `data` echoes the full `contractRollOutcome` plus `newPriceCentsPerUnit`, `deliveryDay` and `deliveryYearIndex` (`:985-991`), so the agent can observe the fee and spread after the fact.

## What is broken or missing for an AI agent

- **Caller-supplied fee replaces the published fee** (F-02): `numberArg(input, 'feeCentsPerUnit', 0)` is spread into the helper whenever positive (`:904,911`), so an agent (or a buggy provider schema) can pay 1¢/bu instead of the calibrated 4¢/bu midpoint. No `ignoredArgs` or override notice is emitted.
- The rolled contract keeps `status: 'open'`, so it will later run through `settleDueForwardContracts` (`src/farmbench/engine/market-system.ts:24,184`; `marketing-contracts.ts:655-663`). That is correct, but it means the roll fee is a one-time cash debit while the repriced contract's P&L only materialises at delivery — an agent checking NAV immediately after the roll sees only the fee, not the spread.
- No pre-flight quote tool: the agent must call the mutating tool to learn `feeCents` and `priceDeltaCents` (Stage 1). [[lat.md/tool-catalog#Markets and logistics]]

## How to fix

- Drop the `feeCentsPerUnit` argument path (`:904,911`) and always use `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU`; add a regression test that a 10 bu roll always debits 40¢ regardless of any caller-supplied fee argument.
- Add a read-only `quote_contract_roll` tool returning `contractRollOutcome` for a contract id at the current market price, so the agent can plan without mutating.
- Echo the engine fee band in the tool result data (`publishedFeeCentsPerUnit`) so a provider can verify the charge.

## Evidence

Source-verified: `advanced-systems.ts:861-864,874-903,884-885,904,910-911,920-948,949-971,972-992,1715`; `marketing-contracts.ts:4,675-683,655-663`; `market-system.ts:24,184`; `input-schema-fallbacks.ts:231,289,368`. Runtime dispatcher probe unavailable (see folder README / F-08).
