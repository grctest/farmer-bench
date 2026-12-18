# Stage 2 — Opening and eligibility

**Stage verdict: Partially functional.** Eligibility/cash gates are enforced before any posting and a rejected opening posts nothing, but the id allocator is count-based (FUT-04) and the advertised `crop_id` spelling is ignored (FUT-05).

Persona: seed `1`, standard ruleset/scenario, 365-day horizon. All claims **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence class |
|---|---|---|
| Exposed — one `buy_futures` entry, domain `markets`, phase `M/A/E`, dry-run admitted | Pass | source-verified |
| Exposed — schema admits handler args/aliases | **Fail (FUT-05)** | source-verified |
| Reachable — no hidden enabling tool; cash is the binding gate | Pass | source-verified |
| Executed — all validation precedes the first posting | Pass | source-verified |
| Effective — margin and fee charged once from state-derived notional | Pass | source-verified |
| Observable — rejection codes specific and enabling tool named | Pass | source-verified |
| Settled/durable — position persisted with unique id and dates | **Fail (FUT-04)** | source-verified |
| Repeatable — repeated open/close can reuse a live id | **Fail (FUT-04)** | source-verified |

## Complete trace

| Element | Current source reality |
|---|---|
| Public tool / action / exact schema | `buy_futures` (`markets`, action `buy_futures`, phase `M/A/E`, `order: 63`). Generated closed schema keys (`input-schema-fallbacks.json`): `action`, `crop`, `crop_id`, `cursor`, `deliveryDay`, `filter`, `fromDay`, `from_day`, `limit`, `offset`, `qty`, `quantityBu`, `side`, `status`, `toDay`, `to_day`, `yearIndex`, `year_index`, paging and id keys; `additionalProperties: false`; `dry_run: boolean` added because `markets` is in `DRY_RUN_DOMAINS` (`registry.ts`, lines 235–242). |
| Registration / availability | Single entry `src/farmbench/tools/registry/markets.ts#buy_futures` (line 1141). `availableToolsForState` admits it in morning/afternoon/evening; no `prerequisite`, `available`, `placeholder` or `agentSafe:false` on the entry. No duplicate (registry uniqueness guard). |
| Handler | Reads `crop` via `stringArg` (line 1149 — FUT-05), bushel-only crop block (line 1151), `deliveryDay` (1157), engine quote `futuresQuoteCents` (1174), `qty`/`quantityBu` (1189), `side` (1197, `long\|short`), notional `round(qty × entryPrice)` (1202), margin `max(1, round(notional × 0.08))` (1203), fee `exchangeFeeCents(notional)` (1207), cash check `cashCents < margin + fee` → `INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line` (1208–1217), day validation 1..365 (1218–1229), id generation (1230 — FUT-04). |
| Engine mutation | Debit `margin` / credit `cash` for the initial deposit (`postLedgerEntry`, 1244–1260); exchange fee debit `marketing` / credit `cash` with `onceKey = futures-exchange-fee:<id>:open` (`postExchangeFee`, 1261–1267); position appended to `market.positions` (1279); `finance.cashCents` recomputed from the ledger (1275). |
| Scheduler / Night caller | Not needed to open; the resulting position is marked and enforced the same Night by `createMarketSystem` (`market-system.ts`, lines 553–555). |
| Persisted state / invariants | `FuturesPosition` with `id`, `crop`, `expiryDay`, `expiryYearIndex`, `quantityBu`, `side`, `entryPriceCents`, `marginCents`. No persisted high-water sequence; no uniqueness assertion for market positions (FUT-04). |
| Observation / alert | Returns `OK` with the position, `notionalCents`, `feeCents`, `quoteSource: 'engine-term-structure'`, `spotPriceCents`; rejection data includes `enablingTool` for insufficient cash. |
| Ledger / NAV | Deposit moves cash → margin (margin is a par NAV asset via `futuresMarginAssetCents`); fee hits `marketing`; balanced by `postLedgerEntry`. |
| Exact symbols | `tools/registry/markets.ts#buy_futures:1141`, id line 1230, ledger lines 1244–1267; `engine/markets.ts#exchangeFeeCents:175`, `#postExchangeFee:189`, `#futuresQuoteCents:725`; `engine/ledger.ts#postLedgerEntry:150`. |

## Reality vs intent

- Published eligibility in `events-markets.md` ("Contracts and futures") is margin, carry and settlement from constants: all satisfied. There is no published futures capacity gate; cash and the bushel-only deliverable are the binding constraints, both enforced before posting.
- A rejected opening posts nothing: every guard (crop block, quote, quantity, side, notional, cash, day) precedes `postLedgerEntry`. `dry_run` is admitted for the domain, giving a non-destructive preview path.
- The only integrity gap is the id: `FUT-<year>-<day>-<positions.length+1>` can be reused after a close leaves a shorter array, and the duplicate is not caught by `assertStateInvariants` (FUT-04). The option module shows the intended pattern — `advanced-systems.ts#nextOptionPositionSequence` reads a high-water suffix and refuses reuse.
- `crop_id`/`cropId` is advertised but unread by the handler (FUT-05); see [findings-and-fixes.md](findings-and-fixes.md).
