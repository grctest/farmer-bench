# Stage 7 — Cooling and florist contracts — high-input flower farmer

Verdict: **Partially functional**. Evidence: **source-verified** / **committed-artifact**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | `sell_direct`, `sign_specialty_contract`, `settle_specialty_contract`, `settleDueCollections` | `tools/registry/market-channels.ts#marketChannelsToolEntries`, `tools/registry/markets-specialty.ts#specialtyMarketToolEntries`, `engine/marketing-contracts.ts#settleDueCollections` | generic specialty + direct tools live | source-verified |
| Reachable | standing gate | `market-channels.ts:359` `buyerStandingBlock`, `engine/buyer-standing.ts#buyerStandingBlock` | blacklisted buyer blocked — **now fixed (AUD-03)** | source-verified |
| Effective | caller-price rejection | `engine/market-sale-paths.ts#settledLotPriceCents` | state-derived price | source-verified |
| Effective | cull outlet | `engine/direct-channels.ts#isCullChannel` | no channel accepts `cull` (HI-06) | source-verified |
| Settled | receivables | `engine/marketing-contracts.ts#settleDueCollections`, `engine/ledger.ts#postLedgerEntry` | one-time cash/receivable posting | source-verified |

## Trace

- **Exposed / reachable:** florist direct sale and specialty contracts are available; standing block is live.
- **Executed / effective:** prices from state; delivery windows and IP/identity gates are generic specialty mechanics.
- **Settled:** receivables settle once.
- **Repeatable:** no runtime replay.

## Gaps / now-fixed

- **Now-fixed AUD-03:** standing block called in `sell_direct`.
- HI-06 (High): no `flower_cull` outlet; documented `floristStandingAgreement`-style flower contract is generic specialty only.

## Verdict rationale

Standing and contract settlement are sound; the missing cull outlet and unprobed runtime keep this partial.
