# Orientation

## What the docs promise

`lat.md/core-primitives.md#Identifiers` fixes twelve run-local prefixes in `src/farmbench/core/ids.ts#ID_PREFIXES`: `F` (field), `M` (machine), `I` (implement), `W` (worker), `H` (herd), `L` (lot), `B` (bin), `P` (parcel), `C` (contract), `WO` (work order), `POL` (policy), `DOC` (document). `createId` zero-pads to at least three digits and `parseId` rejects anything not in canonical `PREFIX-###` form. `nextSequenceNumber` takes one past the highest existing sequence (never `length + 1`); `uniqueNoticeId` suffixes repeated notice bases; `stableNoticeId` derives a notice id from the event key alone; `uniquePrefixedId` and `nextSequenceAfter` allocate above the highest in-use/high-water sequence.

`lat.md/invariants.md#Invariant hub` promises `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs "uniqueness across the twelve id collections plus bound machine and operator" at each validated tick, and `lat.md/state-seams.md#Catalog references` promises state does not embed catalog objects, so an id re-mint would be caught as a stale state reference.

## Collections and the promise for each

| Prefix | Collection | Where the hub checks it | Allocation on creation |
|---|---|---|---|
| `F` | field | `UNIQUE_ID_COLLECTIONS.field` (`invariants.ts:1473`) | `ids.ts#nextFieldId` scans live fields + parcel/lease/work-order refs; lease and land-auction tools call it (`leases.ts:643,790,1083,1815`, `land-auctions.ts:559`) |
| `M` | machine | `machine` + `bound machine` (`invariants.ts:1453,1500`) | `ids.ts#nextMachineId` scans live machines + term loans, work orders, scheduled, programs applications, auctions |
| `I` | implement | `bound attachment` (`invariants.ts:1504`) | **No `createId('implement')` path**; implements are machine rows/attachments |
| `W` | worker | `labour worker` (`invariants.ts:1496`) | `labor.ts:627` `W-${nextSequenceNumber('worker', existing)}` (not padded) |
| `H` | herd | `herd` (`invariants.ts:1463`) | `registry-livestock-sales.ts#allocateHerdId` (line 132), high-water `extendedSystems.herdIdHighWater` |
| `L` | lot | `inventory lot` (`invariants.ts:1462`) | Many mints; `input-market.ts` uses posting length, `field-work.ts:1805` uses `inventory.length + 1` |
| `B` | bin / colony | `apiary colony` (`invariants.ts:1465`) | `apiary-gates.ts#allocateColonyId`, persisted `apiaryColonyHighWater` |
| `P` | parcel | `parcel` + `leased parcel` (`invariants.ts:1452,1479`) | Catalog/starting-state parcel ids; `nextFieldId` references them |
| `C` | contract | not in `UNIQUE_ID_COLLECTIONS`; forward contracts use `FWD-...` (`marketing-contracts.ts:708`) | `marketing-contracts.ts:708` state-scoped monotonic suffix |
| `WO` | work order | `work order` (`invariants.ts:1472`) | `scheduler/work-orders.ts#allocateWorkOrderId` from `workOrderIdSequence` + `highestWorkOrderSequence` |
| `POL` | policy | delegated `assertInsuranceState` (unique non-empty ids) | `insurance.ts:456` `POL-${policies.length + 1}`; cancel keeps the row so length does not shrink |
| `DOC` | document | delegated validators | No `DOC-` mint in `src/` |

Machine/operator ids are additionally checked as `bound machine`, `bound attachment` and `bound operator` derived from `state.workOrders` (`invariants.ts:1500-1511`, `scheduler/work-orders.ts#boundMachineIds`/`boundOperatorIds`).

## Runtime orientation (seed 1)

`stateUniquenessChecks(state)` returned 20 rows on the opening state (all `unique: true`): parcel 1, machine 10, term loan 0, structure 6, inventory lot 4, herd 1, apiary colony 0, event 0, obligation 0, notice 0, scheduled item 0, work order 0, field 1, lease 1, leased parcel 0, leased field 0, labour worker 0, bound machine 0, bound attachment 0, bound operator 0. `stateProbeAudit(state)` reported `uniqueness: 20 collections unique`.

Opening ids: fields `[F-001]`, herds `[H-001]` (60 layer head), machines are the 10 catalog equipment ids (`utility_tractor_75` … `field_cultivator_15ft`, not `M-###`), inventory lots `L-001..L-004`, parcel `home_place_40`, lease `home_place_40`.

## Findings from this stage

- `nextMachineId` returns `M-1` (no zero-pad) while `parseId('machine', 'M-1')` throws — see finding F3 in [findings-and-fixes.md](findings-and-fixes.md).
- `home_place_40` is both parcel and lease id at baseline — see finding F6.
- `I`, `C`, `DOC` prefixes are not minted by the code paths that own those entities (implements are machine rows; contracts use `FWD-`).
