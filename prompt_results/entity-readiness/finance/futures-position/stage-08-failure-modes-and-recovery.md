# Stage 08 — Failure modes and recovery

**Verdict: Functional for the enumerated guards.**

## Evidence matrix

| Forced guard | Code / path | Behavior | Class |
|---|---|---|---|
| Insufficient cash | `tools/registry/markets.ts:903-909` | `INSUFFICIENT_FUNDS`, original state returned | S |
| Ineligible (bunch) crop | `markets.ts:847-850` via `engine/market-sale-paths.ts#bushelOnlyCropBlock` (`43-76`) | `NON_BUSHEL_LOT` with expected `bu` | S |
| No engine quote | `markets.ts:878-883` | `INVALID_HEDGE`, no posting | S |
| Missed close / covenant breach | `market-system.ts#enforceFuturesMaintenance` (`997-1030`) + `lender.ts#checkLenderCovenants` | Forced liquidation posts balanced entries; `MARGIN_LIQUIDATION` notice; no exception | S |
| Caller-forged price | `markets.ts:870-877` (`futuresQuoteCents`), `IGNORED_SALE_PRICE_ARGS` (`markets.ts:118-130`) | Caller price never enters entry/close mark | S |
| Duplicate settlement | `markets.ts:995` `UNKNOWN_POSITION`; `market-system.ts:1015-1017` filter | Second close rejected; no double posting | S |
| Blocked sale | `engine/lender.ts#pledgedSaleAllowed` (`679-691`), call sites enumerated in stage 05 | `SALE_REQUIRES_LIEN_RELEASE` with `release_lien` hint, no cash moved | S |

## Complete trace

- **Registry / availability**: guard codes registered in `tools/tool-codes.ts#TOOL_RESULT_CODES` (e.g. `SALE_REQUIRES_LIEN_RELEASE` at `398`); `toolStatusForCode` maps to `rejected`, not a harness error.
- **Handler**: all rejection branches return the unchanged `state` object; no ledger writes precede them.
- **Engine mutation on success only**: `postLedgerEntry` after all gates (`markets.ts:936`).
- **Scheduler / Night**: `market-system.ts:328`; rejection never cancels the night pass.
- **Persistence / invariants**: no partial position without margin; ledger balanced by `assertLedgerBalanced` (CA `finance.md#Ledger`).
- **Observation / recovery**: each rejection names the fix (`enableTool`/`reason`); agent can add cash, correct crop/qty, record lien release, or let Night liquidate.
- **Evidence class**: S; no runtime probe. Guard paths were read, not executed.
