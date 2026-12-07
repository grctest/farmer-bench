# Stage 1 — Orientation

From the docs, enumerate the twelve id collections plus machine and operator ids
and the uniqueness promise for each.

## Evidence matrix

| Collection | Uniqueness asserted in hub | Source |
| --- | --- | --- |
| land parcels | Yes | `invariants.ts:1254-1257` |
| machinery machines | Yes | `1258-1261` |
| term loans | Yes | `1262-1265` |
| structures | Yes | `1266-1269` |
| inventory lots | Yes | `1270-1273` |
| livestock herds | Yes | `1274-1277` |
| apiary colonies | Yes | `1278-1281` |
| events | Yes | `1282-1285` |
| obligations | Yes | `1286-1289` |
| notices | Yes | `1290-1293` |
| scheduled items | Yes | `1294-1297` |
| work orders | Yes | `1298-1301` |
| fields | Yes | `1309-1312` |
| leases / leased parcel / leased field | Yes | `1313-1330` |
| labour workers | Yes | `1333-1336` |
| bound machine / attachment / operator | Yes | `1337-1339` |

## Per-stage trace

- **Tool/schema:** N/A.
- **Registration/availability:** N/A.
- **Handler:** N/A.
- **Engine mutation:** N/A.
- **Scheduler/Night caller:** N/A.
- **Persisted state/invariants:** `assertUniqueIds` inside the hub.
- **Observation/alert:** duplicate throws
  `state contains duplicate <label> IDs`.
- **Ledger/NAV:** posting ids are separately unique in `assertLedger`
  (`invariants.ts:1134-1148`).
- **Source symbol:** `src/farmbench/engine/state/invariants.ts#assertUniqueIds`.
- **Evidence class:** source-verified.

## What works

Every core collection named by the docs is in the sweep, plus the operator and
machine bindings.

## What is broken or missing

The enumeration is hand-maintained; it stops at the core collections and does
not include extended id collections (F-ID-01).

## How to fix

See F-ID-01.
