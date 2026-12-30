# Failure modes and recovery

## Scope

Enumerate a missing counterparty key, an out-of-range standing, a blocked sale on low standing, a missed lease notice and a caller-forged band. Verify each rejection is specific, non-destructive and recoverable.

## Evidence matrix

| Failure | Rejection | Non-destructive | Specific + recoverable | Source | Evidence |
|---|---|---|---|---|---|
| Missing neighbour id | `UNKNOWN_NEIGHBOUR {neighbourId}` | returns same `state` | no `enablingTool` (recover via `get_community`) | `tools/registry/community.ts:920-923,1439-1441` | `source-verified` |
| Unknown `neighbour:<id>` reputation read | fabricated neutral record (no existence check) | read-only | **misleading** | `tools/registry/community.ts:471-482` | `source-verified` |
| Bare id `neighbour-town` on `get_reputation` | fabricated neutral record | read-only | **misleading** | `tools/registry/community.ts:443-482` | `source-verified` |
| Out-of-range standing | no tool accepts a score; `adjustNeighbourStanding` clamps 0..100; invariant rejects non-int/out-of-range | yes | yes | `community.ts:553-580`; `state/invariants-community.ts:47-49` | `source-verified` |
| Blocked sale on low standing | **no band gate exists** — only a ±5% multiplier; town sales are refused by kind anyway | n/a | **not implemented** | `registry/community.ts:920-937` | `source-verified` |
| Missed lease notice | town is not a lessor; n/a | n/a | n/a | `reputation.ts:161-178` | `source-verified` |
| Caller-forged band | schema is closed (`additionalProperties:false`); unknown key ⇒ `VALIDATION_ERROR` | returns same `state` | yes | `tools/registry.ts:455-480`; `runner/tool-validation.ts:252-335` | `source-verified` |
| Donation outside 5 km | `INVALID_COUNTERPARTY {distanceKm, maxDistanceKm, reason, enablingTool:'get_community'}` | returns same `state` | yes | `registry/community.ts:296-310` | `source-verified` |
| Duplicate donation | `DUPLICATE_DONATION {transferId, neighbourId}` | returns same `state` | yes | `registry/community.ts:332-341` | `source-verified` |
| Wrong kind for donation | `INVALID_COUNTERPARTY {kind, validKinds, enablingTool}` | returns same `state` | yes | `registry/community.ts:285-295` | `source-verified` |
| Out-of-phase donation | `INTAKE_CAPACITY_EXCEEDED {phase, enablingTool:'end_phase'}` | returns same `state` | code is semantically misleading (capacity, not phase) | `registry/community.ts:326-331` | `source-verified` |
| Intake cap | `INTAKE_CAPACITY_EXCEEDED {quantity, remainingUnits, nextWindow, enablingTool:'end_day'}` | returns same `state` | yes | `registry/community.ts:1531-1545` | `source-verified` |
| Missing `actingAs` | `NO_AUTHORITY {actingAs, required, enablingTool:'delegate_work_order'}` | returns same `state` | yes | `registry/community.ts:311-325` | `source-verified` |
| Missing loan | `UNKNOWN_LOAN` | returns same `state` | yes | `registry/community.ts:1345-1347` | `source-verified` |
| `productId` alias on `donate` | falls through to cash branch → `VALIDATION_ERROR {amountCents:0}` | returns same `state` | **misleading** (TWN-M3) | `registry/community.ts:1445-1460` | `source-verified` |

## Trace

- **Every rejection returns the original `state` object** for the tested branches (no partial mutation), matching the dispatcher's per-call atomicity.
- **Recovery hints:** `enablingTool` is present on donation refusals and `NO_AUTHORITY`; the trade/equipment/unknown-id refusals return only the id.
- **Band gate:** no `communityStandingBand` comparison exists in any town-facing handler. A hostile town still completes `donate`, `share_equipment`, `file_complaint`, and `return_equipment` unchanged (only the multiplier values move). The prompt item "blocked sale on low standing" has no implementation for this entity.
- **Caller-forged state:** `donate` and `share_equipment` read no caller standing/band/fee; `share_equipment` echoes a supplied `feeCents` in `ignoredArgs` and uses the engine fee.
- **Retry/recovery:** `DUPLICATE_DONATION` prevents replay on the same day/lot; a new day derives a new `transferId`; `end_day` reopens the intake; `respond_to_complaint` restores standing and consumes the complaint record.
- **Out-of-phase donation** is reported as `INTAKE_CAPACITY_EXCEEDED` even though the phase, not the capacity, caused it — a recovery-friction mismatch (TWN-L3).
- **Exact symbols:** `donationPreconditions`, `deriveDonationTransferId`, `findNeighbour`, `validateToolArgs`, `assertNeighbours`, `adjustNeighbourStanding`.

## Status

- Failure modes/recovery: **partial** — most rejections are specific and non-destructive; band-gate refusal is absent and three refusal paths are semantically misleading (`UNKNOWN_NEIGHBOUR` without enabling tool, fabricated neutral reputation record, phase reported as intake capacity).
- Evidence class: `source-verified`
- Runtime probe: not performed
