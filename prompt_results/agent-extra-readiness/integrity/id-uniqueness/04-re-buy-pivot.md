# Re-buy pivot

## What the loop needs

Re-buy livestock and machines so array lengths are reused and new ids are minted; no new id may equal a still-referenced id from before the pivot.

## Probe (seed 1)

| Action | Result | Id outcome |
|---|---|---|
| `buy_livestock {species:'layer', head:60}` after selling all 60 | `OK` | returns **`H-001`** (same herd row reused; no new id minted; `herdIdHighWater` stays `null`) |
| `buy_livestock {species:'sheep', head:10}` (new species) | `OK` | mints **`H-002`**, persists `herdIdHighWater: 2` |
| `buy_machine {equipmentId:'skid_loader_bucket', used:true}` after selling `M-1` | `OK` | mints **`M-2`** — not recycled (`programsState.applications` still names `M-1`) |
| lease `skid_loader_bucket` → force expiry → re-lease | `OK` after returning | first lease `M-1`; re-lease **`M-2`** (stale `scheduled` `LEASE-M-1-*` rows keep `M-1` in `nextMachineId`'s scan) |

After every action `assertStateInvariants` passed and `stateUniquenessChecks` stayed `unique: true` for `herd` and `machine`.

### Latent recycle test (same seed, synthetic reference cleanup)

`src/farmbench/core/ids.ts#nextMachineId` only scans live machines plus `termLoans`, `workOrders`, `scheduled`, `programsState.applications` and `machineAuctions`. It does **not** scan notices and has **no persisted high-water**:

- with machine `M-1` + scheduled `LEASE-M-1-2` → `M-2`
- after the returned machine and scheduled rows are removed (the intended post-return state) → **`M-1`**
- with only `NOTICE-LEASE-EXPIRED-0-1-M-1` still in `state.notices` → **`M-1`**

So if the stale lease-payment rows are ever cleaned (the `machinery-system.ts` return path leaves them behind and the `obligations-night.ts` path does clean them — see F5), the re-lease would remint `M-1` while a persisted notice still names `M-1`.

## What works

- Buying a second machine after a sale did not recycle: `M-2`.
- New-species herd allocation honours `herdIdHighWater` (`H-002`).
- Both pivots left the state invariant-clean.

## What is broken / missing for an AI agent

- Same-species livestock re-buy reuses the existing zero-head herd id (`H-001`) instead of minting a new id; the agent cannot tell a "new herd" from a restock.
- `nextMachineId` is reference-scan based with no high-water; recycling after reference cleanup is possible (F1).
- `nextMachineId` emits `M-1` (non-canonical); `parseId` rejects it (F3).
- `nextFieldId` has the same structural weakness only mitigated by scanning lease/parcel references; not exercised by this pivot.

## Evidence class

`runtime-probed` (seed 1) + `source-verified`.
