# Stage 5 — Task assignment, review and delegation

Persona/seed: food-bank donor, `farmbench-audit-foodbank-01`, `standard`, default opening farm, 365-day/4-phase horizon. Method: source-only; no runtime probe.

## Requirement

`donate` and `trade_with_neighbour` validate neighbour ID, lot and quantity before mutating inventory; `ORG_OWNER_ID` governs who may commit the farm's produce; a rejected donation rolls back without removing the lot or minting standing; alias keys normalize; a caller cannot route a donation through a sale handler by relabelling it.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Partial | source-verified — FB-M1, FB-M4 |
| Effective | Partial | source-verified |
| Observable and recoverable | Pass | source-verified |
| Settled and durable | Pass (structure) | source-verified |
| Repeatable and economical | Pass (structure) | source-verified |

## End-to-end trace

- **Public tool/action and schema.** `donate` and `trade_with_neighbour` generated mutation schemas; `actingAs`/`operator`/`operatorId` admitted for `donate`; neighbour aliases normalized by `normalizeToolArgKeys` (`registry-types.ts:354-394`).
- **Registration and availability predicate.** Orders 85 and 87 in `communityToolEntries`, phase `M/A/E`, one entry each, no availability predicate.
- **Handler.** `donate`: neighbour validation (1400–1403), product/quantity validation (1404–1417), lot resolution and `lotIndex`/quantity check (1419–1429), `donationPreconditions` authority check (307–320, via `ORG_OWNER_ID`/`canSupervise` from `delegation.ts:30/57`), then safety/capacity, then mutation. `trade_with_neighbour`: neighbour (891–894), kind (895–906), product (907–914), quantity (915–922), lot (994–1017), but **no `actingAs` check** (FB-M4).
- **Engine mutation.** Rejections return the unchanged `state` object (e.g. 1402, 1414, 1424, 1441, 1472) — non-destructive; standing is written only inside `commitDonation` after all gates pass.
- **Scheduler/Night caller.** None; both are direct synchronous tool mutations.
- **Persisted state and invariants.** `assertCommunity`/`assertFoodBankIntake`/`assertReputation` validate post-state; dispatcher applies `assertStateInvariants` before commit.
- **Observation/alert.** `UNKNOWN_NEIGHBOUR`, `VALIDATION_ERROR`, `INSUFFICIENT_INVENTORY`, `NO_AUTHORITY` (with `enablingTool: delegate_work_order`), `INVALID_COUNTERPARTY`.
- **Ledger/NAV settlement.** Product donation posts no ledger entry; trade sale posts `cash`/`other_income` through `applyCashLedger` or `sellSpotLot`.
- **Exact source symbols.** `tools/registry/community.ts#donate`, `#trade_with_neighbour`, `#donationPreconditions`, `#mirrorNeighbourStanding`; `engine/delegation.ts#ORG_OWNER_ID`, `#canSupervise`; `engine/community.ts#findNeighbour`, `#resolveDonationLot`; `tools/registry-types.ts#normalizeToolArgKeys`.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| Neighbour/lot/quantity validated before mutation in both tools | source-verified | `donate` 1400–1429; `trade` 891–922, 994–1017 | Confirmed |
| `ORG_OWNER_ID` governs produce commitment in `donate` | source-verified | `#donationPreconditions` 307–320 | Confirmed |
| `ORG_OWNER_ID` governs in `trade_with_neighbour` | source-verified | no `actingAs` read in handler | **FB-M4** |
| Rejected donation is non-destructive | source-verified | unchanged `state` returned on every rejection branch | Confirmed |
| Alias keys normalize | source-verified | `normalizeToolArgKeys`, `stringArgAny` for neighbour/lot; product alias ignored in `donate` | Partial — FB-M1 |
| Donation cannot be relabelled as a sale | source-verified | separate handlers; `donate` never calls `buildSettlementTicket`; trade rejects `food_bank` kind | Confirmed |

## Findings

FB-M1 (High), FB-M4 (Medium), FB-L1 (Low) — see [findings-and-fixes.md](findings-and-fixes.md).

## Verdict

**Partially functional.** Authority, validation and rollback are real on the donation path; the product alias and the trade path's missing authority check are the gaps. Runtime not re-probed.
