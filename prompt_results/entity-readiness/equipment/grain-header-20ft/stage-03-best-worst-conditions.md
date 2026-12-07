# Stage 03 - Best and worst conditions

**Stage question:** Do weather, trafficability, lodging and stone state reach the loss model and the work-order gate, and does observation warn before commit?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| Lodging adds bounded rotor loss | src/farmbench/engine/harvest.ts#combineLossFromSettings (355) lodgingPct branch | source-verified | Confirmed |
| Pre-commit lodging alert | src/farmbench/engine/observe-alerts.ts (crop:lodging) | source-verified | Confirmed |
| Frozen ground pauses an active order | src/farmbench/engine/machinery-system.ts#createMachinerySystem frozenPaused | source-verified | Confirmed |
| Loss input is settings/order-derived, not a persisted stand condition | src/farmbench/engine/machinery-system.ts#applyCombineLoss (1449) | source-verified | Gap (Medium) |
| Weather wear multipliers apply to header hours | src/farmbench/engine/machinery.ts#weatherWearMultiplier (193) | source-verified | Confirmed |

## Trace

harvest order -> field weather/trafficability -> order gate -> header hours -> combineLossFromSettings -> applyCombineLoss -> lot. -> observation (buildObservation) -> ledger/NAV (postLedgerEntry, scoreFarmRun) -> invariants (assertStateInvariants)

## Source-verified specifics and gaps

- Lodging and wet-field signals are observable before commit.
- Header loss is driven by settings and the order fields rather than a persisted stand condition, so a ruined stand and a perfect one differ mainly through lodging and moisture inputs (Medium).
