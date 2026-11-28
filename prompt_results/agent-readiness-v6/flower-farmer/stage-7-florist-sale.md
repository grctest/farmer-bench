# Stage 7 — Florist sale — cut-flower farmer

Verdict: **Partially functional**. Evidence: **source-verified** / **committed-artifact**; runtime behavior **not runtime-probed**. Audit control: seed 1 (not executed), ruleset `standard`, opening scenario `standard`, horizon 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | `sell_direct` | `tools/registry/market-channels.ts#marketChannelsToolEntries` | single entry; `florist_direct` channel in catalog | source-verified / committed-artifact |
| Reachable | standing gate | `market-channels.ts:359` `buyerStandingBlock(state, channelId)` | blacklisted buyer blocked before pricing — **now fixed (AUD-03)** | source-verified |
| Effective | caller-price rejection | `market-channels.ts:728` `getBuyerStanding`, `engine/market-sale-paths.ts#settledLotPriceCents` | state-derived price; caller price echoed as ignored | source-verified |
| Effective | channel acceptance | `engine/direct-channels.ts#directCapacityRemaining`, `#isCullChannel` | `bunch` capacity, `florist_a/b/c` grades; no cull channel exists | source-verified |
| Settled | cash / inventory | `engine/ledger.ts#postLedgerEntry`, `engine/markets.ts#sellSpotLot` | one-time cash posting; bushel-only paths reject flower lots | source-verified |

## Trace

- **Exposed / reachable:** seller can address `florist_direct`; standing and capacity are checked before price.
- **Executed:** dispatcher routes to the real handler; standing block returns `code` + `enablingTool`.
- **Effective:** prices/quantities come from persisted lot state, not caller labels.
- **Observable / recoverable:** enabling tool on standing block; no runtime probe.
- **Settled / durable:** single cash post; no duplicate consumption source-verified.
- **Repeatable:** a second sale follows the same gate.

## Gaps / now-fixed

- **Now-fixed AUD-03:** `buyerStandingBlock` is called in `sell_direct`; do not re-report.
- FF-03 (High): no `flower_cull` channel — `cull` bunches cannot be sold at any outlet (`isCullChannel` false for all catalog channels).

## Verdict rationale

The primary florist sale gate is now sound; the missing cull outlet and unprobed runtime keep the stage partial.
