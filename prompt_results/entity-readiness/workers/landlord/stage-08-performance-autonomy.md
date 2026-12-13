# Stage 8 - Performance, coaching and autonomy

Stage verdict: **Partially functional**.

The agent can see standing, the request status, the deadline and the next enabling action, and good dealing measurably improves terms. The landlord's own decision is not simulated: the agent decides on its own request.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Visible state | `get_reputation`; `negotiate_lease` returns the score, discount and request; `get_land_auctions`-style readout of renegotiations (registry/land-auctions.ts). |
| Next enabling action | `enablingTool: decide_rent_renegotiation` on the request (community.ts:1739); expiry sweep notice at Night. |
| Good dealing improves terms | Standing -> renewal multiplier and renegotiation discount (stage 2). |
| Autonomy | `decide_rent_renegotiation` takes a caller `decision: accept|refuse` and applies it (land-auctions.ts:816-865) - the landlord never counters or refuses on its own. |
| No silent recovery | Standing does not decay or reset; only the explicit ledger entries move it. |

## Findings

- **LL-03 (Medium)** - the landlord's accept/counter/refuse behaviour is a rubber stamp.
