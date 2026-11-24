# Stage 6 — Standing (v4)

## Intended behavior

`prompts/26-custom-hire-operator-farmer.md` §3.6 asks for neighbour standing and counterparty reputation effects on future quotes, with `get_reputation` reads.

## Current state

**Works (source-verified, runtime not re-probed).** `get_reputation` exposes the per-counterparty graph including `contractor` and neighbours; `hire_contractor` adjusts `contractor` reputation for honoured bookings and cancellations (`src/farmbench/tools/registry/machinery.ts:1392,1477`), and `reputationAdjustedContractorCapacityPct` is live in the booking path (F6).

**Broken/missing.** NEW-3: the custom-work revenue path still calls `adjustReputation(working, clientId, ...)` with a raw neighbour id (`src/farmbench/tools/registry/finance.ts:2091-2099`) rather than `neighbourReputationKey(clientId)` plus `adjustNeighbourStanding`, so neighbour standing stays unchanged and the `contractor` score that scales capacity never moves for this persona. Late work therefore has no feedback on future quotes. Source-verified, runtime not re-probed.

## Fix

Write late/failed-job effects under `neighbourReputationKey(clientId)`, call `adjustNeighbourStanding`, and add an explicit `contractor` reputation delta for service outcomes.

## Verdict

Standing tools exist, but service outcomes do not feed the reputation that actually gates capacity.
