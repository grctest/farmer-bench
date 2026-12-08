# Stage 10 - Resale, auction and NAV value

## Stage question

Does selling the second truck post cash and NAV once without disturbing the first truck's asset, through the same 3% + 15,000 c / 4%-to-0.4 / noise / 7,500 c relist / lien rules?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | Four tools registered. |
| Reachable | Pass | source-verified | Owned, unbound, unencumbered. |
| Executed | Pass | source-verified | Handler resolves by `machineId`. |
| Effective | Partial | source-verified | Hammer and net settlement are caller-proof; NAV at mint exceeds the sale quote (NEW-01). |
| Observable & recoverable | Pass | source-verified | Specific codes. |
| Settled & durable | Pass | source-verified | Listing status persists. |
| Repeatable & economical | Pass (technical) | source-verified | Reserve path fails safely. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Commission/transport | `src/farmbench/engine/machinery.ts:1689-1691,1973-1992` | source-verified | Confirmed |
| Depreciation/noise | `machinery.ts:1703-1705,1866-1875` | source-verified | Confirmed |
| Relist fee | `machinery.ts:1697`; `machinery-auction.ts:445-476` | source-verified | Wired |
| Lien gate | `machinery-auction.ts:177-192,412-427` | source-verified | Wired |
| Per-asset NAV | `src/farmbench/engine/scoring.ts:574-577` | source-verified | Wired |
| NAV at mint | `src/farmbench/tools/registry/machinery.ts:1163-1181`; `machinery.ts:565-580,1765,1773-1778` | source-verified | New = cost, quote = 75% (NEW-01) |

## Full trace

- Public tool: `sell_machine`, `list/settle/relist_machine_auction`.
- Handler: filters the machine by id from `state.machinery.machines`; the first truck is untouched.
- Ledger/NAV: cash + equipment + gain/loss.

## Source-verified specifics

- `sellMachine` filters by `machineId`, so disposing the second truck leaves the first in the fleet.

## Gaps

- **NEW-01 (Medium, enhancement pass)**: a new `grain_truck_second` at 4,500,000¢ is scored at 4,500,000¢ NAV (`resaleValueCents = costCents` for new units) while `machineSaleQuoteCents` returns ~3,375,000¢ (0.75 haircut plus hours/age). The ~1,125,000¢ gap persists until the first condition write, against the `machinery.ts:556-564` statement that NAV and quote share one basis. Fix: stamp new units through `realisticResaleValueCents`.
