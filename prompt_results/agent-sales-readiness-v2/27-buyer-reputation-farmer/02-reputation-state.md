# Stage 2 - Reputation state

Question: check `COUNTERPARTY`; are scores real state that the agent can observe and change?

## Evidence chain

- `COUNTERPARTY` (`src/farmbench/engine/reputation.ts:23-55`) is a closed key map (elevator, elevator-staff, processor, landlord, vet, agronomist, crop consultant, nutritionist, contractor, beekeeper, workers, regulator, coop, coop contract, input supplier).
- State: `ReputationState.counterparties` (`src/farmbench/engine/state/types.ts`) is persisted on `FarmState.reputation`; `createReputationState` pre-seeds neutral 50-point records (`reputation.ts:521-528`), and `adjustReputation` (`:238-297`) is the bounded writer (clamped 0..100, integer).
- Writers: sales (`recordSaleReputation`, `:299-307`), defaults (`recordDefaultReputation`, `:274-290`), violations (`recordViolationReputation`, `:310-337`), processor standing (`recordProcessorStanding`, `:346-380`), input suppliers (`recordInputSupplierStanding`, `:433-464`), welfare (`recordWelfareReputation`, `:467-484`), community complaints (`recordCommunityReputation`, `:487-499`).
- Readers/writers reach the tool surface through `get_reputation` and through buyer-standing in the sale and contract tools (stage 1).

## What works

Scores are real persisted integers, bounded, observable, and changed by real events. They are not recomputed from nothing each tick; the graph is state.

## What is broken or missing

- The header (`reputation.ts:1-8`) says the graph records "what second parties remember about the farm's conduct", i.e. the farm's standing with each counterparty. Several call sites phrase it the other way ("buyer standing", "blacklisted buyers"), and the buyer-default path adjusts the farm's score with the defaulting buyer (stage 5). The direction is under-specified in names and comments.
- `recordSaleReputation` gives +1/+2 for any settled sale regardless of size beyond 50,000 cents; there is no negative sale outcome other than defaults/violations, so scores drift upward with volume.
- `adjustReputation` counts `defaults` by substring match on the reason (`reason.includes('default')`, `:270`), so any future reason containing that word increments the counter.

## Agent impact

The agent can observe and move scores, but the meaning of a score (farm's or buyer's standing) is ambiguous.

## Fix

Rename/clarify the direction in types and response fields, add an explicit `counterpartySide` or document "farm's standing with X", and pass a structured event kind to `adjustReputation` instead of substring matching.
