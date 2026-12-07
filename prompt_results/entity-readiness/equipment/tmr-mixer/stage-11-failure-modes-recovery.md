# Stage 11 - Failure modes and recovery

## Stage question

Enumerate missing-component rations, empty feed buffers, empty diesel, muddy or frozen ground, grounded condition, broken/serviced-out wagon, cold-start failure, rejected repair and failed auction. Is each rejection specific and non-destructive with the next enabling tool; does a retry rebind without double charging; and does no failed mix become milk, cash or inventory?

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
| Missing component | `INSUFFICIENT_INVENTORY` (`inputs.ts:670-690`) | buy/order feed | source-verified |
| Bad lot/quantity | `INSUFFICIENT_INVENTORY` (`inputs.ts:700-730`) | correct lot | source-verified |
| Grain/share bounds | `VALIDATION_ERROR` (`inputs.ts:735-760`) | reformulate | source-verified |
| Frozen/soaked feed | `FEED_FROZEN`/`FEED_SOAKED` (`inputs.ts:940-960`) | thaw / override | source-verified |
| Untrafficable pad | `PAD_UNTRAFFICABLE` (`inputs.ts:961-975`) | wait / override | source-verified |
| Dry tank | `FUEL_RESERVE_LOW` (`inputs.ts:1025-1040`) | `refuel` | source-verified |
| No serviceable wagon | `NO_CAPABLE_EQUIPMENT` (`inputs.ts:840-860`) | repair/buy/service | source-verified |
| Calibration overdue | notice + 10% debit | `calibrate_equipment` | source-verified |
| Failed auction | reserve path in `machinery-auction.ts` | `relist_machine_auction` | source-verified |

## Full trace

1. **Public tools** - `mix_tmr` and disposal tools.
2. **Schema** - action-specific.
3. **Handler** - returns `{ state, code, data }` before mutation on each rejection.
4. **Engine mutation** - none on rejection.
5. **Scheduler/Night** - readiness/service progress.
6. **Observation** - `enablingTool` in the rejection data and notices.
7. **Ledger/NAV** - no posting on rejection.
8. **Invariants** - post-invoke state validated.

## Source-verified specifics and gaps

- Every failure has a specific code and an actionable next tool.
- A failed mix cannot become milk, cash or inventory: the ration lot and herd stamp are only written on the `OK` path.
- **TMR-H1** is not a rejection-path defect; it is a success-path over-grant.
