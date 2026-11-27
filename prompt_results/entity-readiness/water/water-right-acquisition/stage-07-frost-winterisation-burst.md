# Stage 07 — Frost, winterisation and burst pipe

**Gate bottom line:** PASS; no remaining core hazard defect.

Read the whole loop as: one right is priced from the catalog, persisted with an expiry, gated at booking and settlement, and refused non-destructively on every guard path.

## Trace

- **Exposed** — `winterise_irrigation` (`field-work.ts:221`), `get_winterisation_status` and `repair_burst_pipe` (`infrastructure.ts:482,542`) plus `manage_water_ops action=frost` (`water-operations.ts:49-82`) are single registrations.
- **Reachable** — `frostProtectionEligibility` rejects bare/non-tender or warm fields (`water-rights.ts:988-1004`); winterisation refuses an already-winterised field and an unfunded caller (`tools/registry-work-orders.ts:1910-1932`).
- **Executed** — `applyWinteriseCompletion` stamps `winterisedYearIndex/winterisedDay` (`water-rights.ts:841-863`) with live callers in `crop-completion.ts:2668` and `registry-work-orders.ts:1993`; `armFrostProtection` charges 18,000¢ and stamps cropId (`water-operations.ts:272-319`).
- **Effective** — `frostPlantingGate` gives 0.65 severe / 0.3 mild stand-failure risk (`water-rights.ts:934-953`); `frostProtectionOutcome` lifts survival by 0.35/0.2 at 18,000¢ (`:1007-1020`); `advanceWaterOpsNight` applies the canonical guard (`water-operations.ts:322-394`).
- **Effective (burst)** — `burstPipeOutcome` yields 65,000¢ and a 21-day `burstUntilDay` (`water-rights.ts:709-728`); Night writes the stamp plus `burstCostPosted` (`agronomy.ts:1594`) and posts the bill once via `agronomy-charges.ts#settleAgronomyCharges:29-63`.
- **Observable** — `get_winterisation_status` exposes deadline 280, daysUntil, overdue, burstActive, burstUntilDay and enablingTool (`infrastructure.ts:488-536`); `waterOpsAlerts` surfaces unresolved arms (`water-operations.ts:629-666`).
- **Settled / repeatable** — `repair_burst_pipe` clears both stamps and charges only when `burstCostPosted` is false (`infrastructure.ts:577-634`); `frostGuardActiveOn` now has live callers (`water-operations.ts:339`, `water-operations.ts:215`) — WF-05.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Deadline, risk and lift constants | `water-rights.ts:645,662,934-953,1007-1020` | source-verified | PASS |
| Winterisation is priced 6,000¢ once | `tools/registry-work-orders.ts:1922-2008` | source-verified | PASS (prior free-winterisation gap fixed) |
| Night burst bills once and repair cannot double-charge | `agronomy-charges.ts:29-63; infrastructure.ts:577-634` | source-verified | PASS |
| Canonical frost-guard predicate is live | `water-operations.ts:339; tools/registry/water-operations.ts:215` | source-verified | PASS (prior dead-helper claim stale — WF-05) |

## Findings raised in this stage

- **WF-05 (Low)** — Several documented "dead helper" claims are stale in the current source See [findings-and-fixes.md](findings-and-fixes.md).
- **WF-08 (Verdict-level)** — Economic viability is not verifiable without an authorized fixed-seed dispatcher probe See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
