# Stage 3: Arrival control

Whether a purchase creates a persisted arrival standstill, and whether a movement certificate is state-minted rather than caller-supplied.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | `buy_livestock`; `manage_livestock action=movement|movement_permit|movement_paperwork` (`registry-livestock-followups.ts:1517-1519`). |
| Reachable | Verified | Livestock ownership; head ≤ herd head and no standstill/withdrawal (`engine/livestock-movements.ts:331-363`). |
| Executed | Verified (symbol) | `issueMovementCertificate` appends a dated transfer row with a minted certificate (`:252-389`). |
| Effective | Verified | `certificateForHerd` reads the newest persisted certificate on or before the ordinal (`:423-462`); caller `certificateId` is echoed as ignored (`registry-livestock-followups.ts:156-157,224-228`). |
| Observable | Verified | Permit result returns `certificateId`, `standstill`, `ignoredArgs`, `enablingTool`. |
| Settled | Verified | Movement rows appended to the ring buffer with the earliest purchase retained (`appendHerdMovement`, `:124-193`). |
| Repeatable | Verified | High-water id derivation avoids duplicate movement ids (`:64-72,105-121`). |

## Trace

- Public tool/action: `buy_livestock`; `manage_livestock action=movement`.
- Registration/availability: livestock domain.
- Handler: `movementFollowup`.
- Engine mutation: `herd.movements`, `purchaseOnFile`, `premisesId`, optional evasion marker.
- Scheduler/Night caller: arrival standstill read by `livestockSaleGate`.
- Persisted state/invariants: `HerdMovementRecordState[]` capped at `HERD_MOVEMENT_CAP`.
- Observation/alert: standstill block and evasion notices.
- Ledger/NAV: evasion fine to `fines`; no cost otherwise.
- Source symbol: `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate`.
- Evidence class: source-verified.

## Verdict

Partially functional. Certificate identity and arrival standstill are state-derived and caller labels are ignored; the evasion fine is cash-capped and can be zero (BF-02).
