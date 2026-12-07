# Verification

## Fixed evidence setup

- Seed: `1` (persona example). Current ruleset. Opening scenario: "standard diversified farm".
  Horizon: 365 days.
- No harness run, no `bun test`, no live model provider and no lat CLI. Runtime behaviour is
  **not re-probed**; claims are **source-verified** from current source.

## What was verified

- Fee helper and band: `src/farmbench/engine/calibrated-finance.ts:44`, `:103-120`.
- Contract schema and signing: `src/farmbench/engine/marketing-contracts.ts:404-700`.
- Delivery, receivable booking and collection: `marketing-contracts.ts:812-1002`, `:1090-1449`.
- Default constants and markers: `marketing-contracts.ts:142-166`, `:301-313`, `:834-1000`.
- Collection caller: `src/farmbench/engine/market-system.ts:435`.
- Absence of callers for `deferredPayStorageFeeCents` and absence of writers for `buyerDefaultKey`.

## What could not be verified

- A seed-1 dispatcher run: whether a deferred-pay contract is signed and delivered, its exact
  receivable, and whether any NPC default occurs. No probe was authorized.
- Whether a withdrawn/rebooked sale path exists; no public withdraw action was found in the
  traced code, so its fail-closed behaviour is unverified.

## Queries used

- `grep` over `src/farmbench` for `deferredPayStorageFeeCents`, `BUYER_DEFAULT_HAIRCUT_PCT`,
  `buyerDefaultKey`, `settleDueCollections`, `settleDueForwardContracts`, `receivableCents`.
- Direct reads of the cited files and lat.md sections.

## Evidence-class summary

| Class | Count |
| --- | --- |
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |
