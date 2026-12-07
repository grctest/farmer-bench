# Stage 11 - Failure modes and recovery

## Stage question

Enumerate over-capacity milking, full tank, missing operator, grounded or broken parlor, mastitis and withdrawal holds, failed cold start, rejected repair and failed auction. Is each rejection specific and non-destructive; does `buildObservation` disclose the next enabling tool; does a retry rebind cow, labour and tank without double-posting milk or cash; and does no failed milking become saleable milk?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Failure | Code and location | Recovery | Evidence class |
|---------|-------------------|----------|----------------|
| Over capacity | `PARLOR_OVER_CAPACITY` (`registry-livestock.ts:1322`) | split cows / second session | source-verified |
| Session busy | `PARLOR_BUSY` (`:1334`) | sell milk / wait | source-verified |
| Full tank | `TANK_FULL` (`:1520`) | `sell_product product=milk` | source-verified |
| Missing specialty | `SPECIALTY_REQUIRED` (`:1360`) | `manage_workforce` | source-verified |
| Worker unavailable | `WORKER_UNAVAILABLE` (`:1400`) | hire/rest | source-verified |
| Broken/grounded | `MACHINE_OUT_OF_SERVICE` (`:1450`) | `repair_machine` | source-verified |
| Withdrawal | `WITHDRAWAL_BLOCKED` (`:1570`) | wait / cow selection | source-verified |
| SCC dump | `SCC_DUMPED` (`:1730`) | treat mastitis | source-verified |
| Cooler | `COOLER_UNAVAILABLE` (`:1440`) | repair tank | source-verified |
| Milk hold | `MILK_HOLD` (`:1490`) | standstill status | source-verified |
| Failed auction | reserve path (`machinery-auction.ts`) | `relist_machine_auction` | source-verified |

## Full trace

1. **Public tools** - collect, sell, repair, auction.
2. **Schema** - action-specific.
3. **Handler** - returns `{ state, code, data }` before mutation on rejection.
4. **Engine mutation** - none on rejection.
5. **Scheduler/Night** - readiness and mastitis progress.
6. **Observation** - `enablingTool` in rejection data.
7. **Ledger/NAV** - no posting on rejection.
8. **Invariants** - post-invoke state validated.

## Source-verified specifics and gaps

- Every failure has a specific code and a next tool; blocked milk is dumped or held, never sold.
- A retry after a queued rejection rebinds the same resources without a double milk posting because the lot is only written on `OK`.
- No gap found.
