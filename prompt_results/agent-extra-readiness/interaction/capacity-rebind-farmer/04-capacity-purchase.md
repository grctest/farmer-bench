# Stage 4 — Capacity purchase

Does buying a machine or hiring crew persist a state mutation visible to capacity computation?

## Intent (docs)

`lat.md/scheduler.md#Capacity`: hiring or buying kit raises binding capacity.

## Source-verified

- `tools/registry/machinery.ts:876` (`buy_machine`) appends a delivered machine and calls `withCovenantCapex` (`:1320`); `hire_worker` in `tools/registry/labor.ts` appends an employed worker. **[source-verified]**
- `capacityResourcesForState:212-228` filters delivered/serviceable machines and counts employed hands, so the next read or phase sees the purchase. **[source-verified]**

## Verdict

**Works.** The purchase is a real state mutation and feeds the capacity derivation. No finding on this stage.
