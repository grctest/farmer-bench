# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree, plus a fixed-seed `--seed 1` dispatcher probe (`run/probe-default-appeal.ts`, output `run/probe-default-appeal.output.txt`).

## Source symbol anchors (prompt-named)

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` | Live-caller chain |
|---|---|---|---|---|---|
| `src/farmbench/engine/marketing-contracts.ts#settleDueCollections` | yes | yes | yes | 2 (def + call) | `settleDueForwardContracts` (`:1182`) ← `createMarketSystem` (`market-system.ts:569`) ← `systems.ts:278` |
| `src/farmbench/engine/marketing-contracts.ts#BUYER_DEFAULT_HAIRCUT_PCT` | yes | yes | yes | 6 | read in `settleDueForwardContracts` (`:1023`) |
| `src/farmbench/engine/marketing-contracts.ts#BUYER_DEFAULT_COLLECTION_DELAY_DAYS` | yes | yes | yes | 5 | `settleDueForwardContracts` (`:1088`, `:1150`) — dead because recovery = 0 |
| `src/farmbench/engine/marketing-contracts.ts#buyerDefaultKey` | yes | yes | yes | 3 | read at `:1020`, cleared via `clearBuyerDefaultMarkers` (`:345`) — **zero writers** |
| `src/farmbench/tools/registry/market-channels.ts#appeal_contract_default` | yes | yes | n/a (tool name) | 11 | `marketChannelsToolEntries` (`:298`) → `tools/registry.ts:173` |
| `src/farmbench/engine/reputation.ts#recordDefaultReputation` | yes | yes | yes | 5 | `marketing-contracts.ts:1179` (dead branch) + `credit.ts:689` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 | observation builder → `buildSalesObservationSlices` |

## Additional helpers checked

| Symbol | Live caller | Status |
|---|---|---|
| `marketing-contracts.ts#appealEvidenceSatisfied` | `market-channels.ts:325` | live |
| `marketing-contracts.ts#restoreDefaultReputation` | `market-channels.ts:450` | live |
| `marketing-contracts.ts#clearBuyerDefaultMarkers` | `market-channels.ts:405` | live |
| `marketing-contracts.ts#BUYER_DEFAULT_COLLECTION_RECOVERY_PCT` | `marketing-contracts.ts:1090` | live, value 0 → collection branch dead |
| `buyer-standing.ts#buyerStandingBlock` | `marketing-contracts.ts:1261`, `sell_direct` (`market-channels.ts:523`) | live |
| `buyer-standing.ts#standingKeyForBuyer` | `getBuyerStanding`, `recordBuyerSale` | live |
| `reputation.ts#adjustReputation` | `recordDefaultReputation`, `recordSaleReputation` | live |

No prompt-named helper lacks a caller. `buyerDefaultKey` has callers for read and clear but no writer, which is the central defect (F-01).

## Source files cited

- `src/farmbench/engine/marketing-contracts.ts` — present
- `src/farmbench/engine/reputation.ts` — present
- `src/farmbench/engine/buyer-standing.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/observe-views-slices.ts` — present
- `src/farmbench/engine/market-system.ts` — present
- `src/farmbench/engine/systems.ts` — present
- `src/farmbench/engine/safety.ts` — present
- `src/farmbench/tools/registry/market-channels.ts` — present
- `src/farmbench/tools/registry/markets.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/tool-codes.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` / `.json` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/marketing-channels.md` | yes (Forward contracts and collections) |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/community-welfare.md#Counterparty reputation` | yes |
| `README.md` | yes |

## Runtime probe

- Command: `bun prompt_results/agent-sales-readiness-v2/35-contract-default-appeal-farmer/run/probe-default-appeal.ts`
- Seed: `1`. Horizon: full 365-day contract-settlement walk at morning/afternoon/evening plus a full deferred-pay delivery/payment cycle through `sign_marketing_contract` and `settleDueForwardContracts`.
- Tool invocations: `get_market_standing`, `sign_marketing_contract` (valid + forged-price), `appeal_contract_default` (no-evidence, granted, denied, band-blacklist).
- Result: exit 0. Key outputs reproduced in the stage documents and summarized in [README.md](README.md).
- Evidence class: `runtime-probed` for the live deferred-pay cycle, the 365-day walk, the injected-marker haircut/blacklist/reputation cascade, the blacklisted-sign `HARNESS_ERROR`, the appeal grant/deny paths, the band-blacklist refusal, the budgeted-observation pruning and the alias reputation read; `source-verified` for the writer-absence and live-caller chains.

## Evidence-class summary

| Claim | Evidence |
|---|---|
| No live writer of `buyer_default:` | `source-verified` (occurrence scan) + `runtime-probed` (`C1` 365-day walk) |
| Haircut math applies when marker present | `runtime-probed` (`D1`: 46,000 → 23,000) |
| Blacklist + standing + reputation cascade | `runtime-probed` (`D1`) |
| Blacklisted sign returns unregistered code | `runtime-probed` (`E1` `HARNESS_ERROR`) |
| Appeal grant is a 50/50 draw | `runtime-probed` (`F2` day 21 granted / day 22 denied) |
| Appeal restores standing/reputation, not cash | `runtime-probed` (`G1`) |
| Observation contracts slice pruned | `runtime-probed` (`A2`, `I1`, `I2`) |
| Reputation written to unread alias key | `runtime-probed` (`D1`, `J1`) |
| Collection delay never changes cash timing | `source-verified` + `runtime-probed` (`D1` `scheduledCollections: []`) |

## Anchor summary

- Prompt anchors checked: 7/7 present, 0 missing.
- Zero-writer anchors: 1 (`buyerDefaultKey` — read/clear only).
- Unregistered tool result codes on the path: 1 (`BUYER_BLACKLISTED`).
- `lat.md` references unresolved: 0.

## Post-implementation verification (2026-12-31)

All commands run from the repo root against the current tree.

| Command | Result |
|---|---|
| `bun test tests/unit/engine/contract-default-appeal-regression.test.ts` | **10 pass / 0 fail** (live solvency default, alias reputation write/read, registered blacklist code, deterministic appeal, exact reputation restore, scoped evidence gate, band-blacklist appeal, standing readout markers, budgeted observation slice, collection settlement without a contracts bucket) |
| `bun prompt_results/agent-sales-readiness-v2/35-contract-default-appeal-farmer/run/probe-default-appeal.ts` | **exit 0**; output saved at `run/probe-default-appeal.after.output.txt` (blacklisted sign `BUYER_BLACKLISTED`; band appeal `APPEAL_DENIED`; `observationDefaultContractsPruned: false`; default `reputationScore` 26 then 51 after grant; no denial day) |
| `bun test tests/unit/engine/p0-contracts-integrity.test.ts -t "contract-default appeal requires evidence"` | **2 pass / 0 fail** (stale `reviewDraw` assertion replaced with deterministic-grant assertion) |
| `bun test tests/unit/engine/enh-slice-09.test.ts` | **8 pass / 0 fail** |
| `bun test tests/unit/engine/enh-slice-26b.test.ts` | **12 pass / 0 fail** |
| `bun test tests/unit/engine/markets-certification-contracts.test.ts` | contract-default tests pass; unrelated 19.5s `label wiring > over-rate spray` test fails (pre-existing) |
| `bun test tests/unit/v6-coop-hedging-farmer.test.ts -t "M-03"` | **1 pass / 0 fail** (low-standing buyer default reachable and appealable) |
| `bun test tests/unit/v6-contract-derivatives-marketer.test.ts -t "deferred"` | **2 pass / 0 fail** |
| `bun test tests/unit/observation-completeness-sales.test.ts` | 8 pass / 1 fail; the sales/contracts observation tests pass, the one failure is an unrelated `NAV bucket livestock must be a safe integer` RangeError |
| `bunx biome check <touched files>` | Only the new regression test needed import/format fixes (applied); remaining formatting findings are pre-existing in `p0-contracts-integrity.test.ts` |
| `lat check` | 263 pre-existing repo-wide errors; no error mentions `marketing-channels` or the new regression test |

Known pre-existing/unrelated failures observed in touched-area suites:

- `tests/unit/engine/markets-lien-buyer-default.test.ts`: two "sale friction" tests return `DELIVERY_REQUIRED` (delivery enforcement unrelated to this report).
- `tests/unit/engine/markets-slot-depth.test.ts`: "granted appeal clears buyer-default markers and files notice" times out on a clock-invariant violation from its malformed clock fixture (any tool call on that state trips it).
- `tests/unit/fail-closed-evidence.test.ts`: its granted-appeal and receiving-inspection fixtures violate the market invariant (`forward contract contract-fc is invalid`) even on a read-only tool.
- `tests/unit/engine/p0-contracts-integrity.test.ts`: "a delivery shortfall writes a seller-shortfall marker and payable" expects an accrued-payable message while the starting cash covers the buyback; shortfall code was not changed.
