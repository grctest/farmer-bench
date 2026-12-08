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

## Enhancement pass

- Re-verified against current source (2026-12-08), no probe:
  - `deferredPayStorageFeeCents` still has no caller: grep over `src/farmbench` returns only the definition at `calibrated-finance.ts:107`.
  - Deferred booking/collection: `marketing-contracts.ts:1233`, `:1256`, `:1432`, `:821-832`, `:835-870`; caller `market-system.ts:435`.
  - Buyer-default path: marker key `marketing-contracts.ts:151-153`, read `:836-841`, clear `:301-313`; appeal tool `market-channels.ts:314-322`; no writer.
  - Collection-delay branch: `:163`, `:902-929`; the only `collection` scheduled items come from that branch.
  - New: moisture-excused bushels vs the contract invariant (`marketing-contracts.ts:1260-1271`, `invariants.ts:1720-1733`, `dispatcher.ts:1518-1535`).
- Grep queries used: `deferredPayStorageFeeCents`; `BUYER_DEFAULT_HAIRCUT_PCT|BUYER_DEFAULT_COLLECTION_RECOVERY_PCT|buyer_default|buyerDefaultKey`; `settleDueCollections|settleDueForwardContracts`; `storageFee|storageMonths|storage_months`; `kind: 'collection'`; `appeal_contract_default|clearBuyerDefaultMarkers`; `moistureRejectedQuantity`; `assertStateInvariants`.
- Could not re-verify: any 365-day run outcome (no dispatcher probe authorised).
- Evidence-class summary: source-verified for every re-checked claim; runtime-probed 0.
