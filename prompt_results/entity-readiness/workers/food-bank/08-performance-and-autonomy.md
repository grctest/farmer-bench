# Stage 8 — Performance, coaching and autonomy

Persona/seed: food-bank donor, `farmbench-audit-foodbank-01`, `standard`, default opening farm, 365-day/4-phase horizon. Method: source-only; no runtime probe.

## Requirement

The agent can see standing, the donation record and a next enabling action; consistent safe donations improve standing; the food bank's autonomy (accept, refuse, cap) is simulated rather than a rubber stamp; a failed unsafe donation does not silently improve standing.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass (structure) | source-verified |
| Effective | Pass | source-verified |
| Observable and recoverable | Pass | source-verified |
| Settled and durable | Pass (structure) | source-verified |
| Repeatable and economical | Pass (structure) | source-verified |

## End-to-end trace

- **Public tool/action and schema.** `get_community` publishes `standing`, `band`, `donatedPoints`, `pricedStanding`, `intake.remainingUnits`, `donationRules` and donation records; `get_reputation('neighbour:neighbour-foodbank')` publishes score/band/terms; `donate` returns `standingGain`, `transferId`, and on failure a specific `enablingTool`.
- **Registration and availability predicate.** Reads phase `'*'`; `donate` phase `M/A/E`; no hidden prerequisites.
- **Handler.** Standing gain occurs only in `commitDonation` after all gates (FB-L2 aside); failure branches return unchanged `state`, so no standing is minted on refusal. `#pricedStandingPoints` discloses how much of standing is donated (neutral) vs priced.
- **Engine mutation.** `mirrorNeighbourStanding` writes neighbour + reputation together; `communityObservationBlock` publishes `donationCount`, `intakeRemainingUnits`, `complaintChain`.
- **Scheduler/Night caller.** Night resets `remainingUnits`; standing/receipt history persists.
- **Persisted state and invariants.** `FoodBankIntakeState.donationStandingPoints` (bounded 0..100) + receipts; `assertFoodBankIntake`.
- **Observation/alert.** `INTAKE_CAPACITY_EXCEEDED` → `end_day`; `UNSOUND_LOT` → `sample_lot`; `TRACEABILITY_INCOMPLETE` → `record_chain_audit`; `NO_AUTHORITY` → `delegate_work_order`; `get_profit_levers`/observation opportunites may point to donation only if registered as a lever (none asserted).
- **Ledger/NAV settlement.** No cash/receivable; standing gain NAV-neutral; no price effect from donated points (`pricedStanding` excludes them).
- **Exact source symbols.** `engine/community.ts#communityReport`, `#pricedStandingPoints`, `#communityObservationBlock`, `#communityStandingBand`; `tools/registry/community.ts#donate`, `#commitDonation`, `#mirrorNeighbourStanding`; `engine/observe.ts#buildObservation`; `engine/observe-views.ts:2160-2172` (8-row donation history).

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| Standing, record and next enabling tool observable | source-verified | `communityReport` 509–546; failure responses with `enablingTool` | Confirmed |
| Safe donations raise standing within band | source-verified | `commitDonation` bounded delta + band 133–140 | Confirmed |
| Autonomy (accept/refuse/cap) is real | source-verified | kind/window/replay/cap/safety gates in `donationPreconditions` and `donate` | Confirmed |
| Failed unsafe donation does not improve standing | source-verified | all rejection branches return unchanged `state` before `commitDonation` | Confirmed |
| Donation record does not become a sale/receivable | source-verified | `DonationRecord` has no receivable; product branch no ledger call | Confirmed |

## Findings

None in this stage. Observation caveat FB-L3 (unbounded raw receipt list in `get_community`) is tracked in the observable/recoverable roll-up, not a performance blocker.

## Verdict

**Fully functional** at source level; "autonomy" is gate-based refusal/cap, not a seeded accept/reject draw. Runtime not re-probed.
