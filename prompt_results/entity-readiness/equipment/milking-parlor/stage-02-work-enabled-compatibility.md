# Stage 2 - Work enabled and compatibility

## Stage question

Is milking done only through a real work order: exactly one registry entry, correct domain and phase, an exported schema accepting cow IDs, stall count and frequency, and a dispatcher-normalized handler; does `checkMachineConfigure` bind the parlor, an operator of adequate skill and the target herd; do 6 stalls cap concurrent cows; and does an over-capacity order reject with an actionable path?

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

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Milking is a livestock collect, not a machine work order | `src/farmbench/tools/livestock/registry-livestock.ts:1238-1300` (`collectLivestock`, product `milk`) | source-verified | Confirmed |
| Parlor or robotic milker required | `registry-livestock.ts:1295-1305` (`PREREQUISITE`) | source-verified | Confirmed |
| Expired lease refused | `registry-livestock.ts:1307-1320`; `machinery.ts#parlorLeaseExpired` | source-verified | Confirmed |
| Stall cap | `registry-livestock.ts:1322-1332` (`PARLOR_OVER_CAPACITY`) | source-verified | Confirmed |
| Session cap | `registry-livestock.ts:1334-1350` (`PARLOR_BUSY`) | source-verified | Confirmed |
| Milker specialty required | `registry-livestock.ts:1360-1400` (`SPECIALTY_REQUIRED`) | source-verified | Confirmed |
| Worker availability/shift cap | `registry-livestock.ts:1400-1440` (`WORKER_UNAVAILABLE`) | source-verified | Confirmed |
| Parlor must be serviceable | `registry-livestock.ts:1450-1465` (`MACHINE_OUT_OF_SERVICE`) | source-verified | Confirmed |

## Full trace

1. **Public tool** - `manage_livestock action:collect`, product `milk`.
2. **Schema** - `herdId`, `product`, `animalIds`, `workerId`.
3. **Handler** - `collectLivestock`.
4. **Engine mutation** - per-cow milk/SCC, milk lot, wear.
5. **Scheduler/Night** - none for the collect itself.
6. **Observation** - block reasons and enabling tools.
7. **Ledger/NAV** - milk lot at catalog value; wages.
8. **Invariants** - session cows <= stalls.

## Source-verified specifics and gaps

- The 6 stalls cap both the requested cows and the session total, with specific `PARLOR_OVER_CAPACITY`/`PARLOR_BUSY` codes.
- A queued rejection (`queuedMilkingRejection`) keeps the herd recoverable by setting `milkingQueued`.
- **MP-L1**: there is no parlor work order; the catalog `construct` capability is not the milking action.
