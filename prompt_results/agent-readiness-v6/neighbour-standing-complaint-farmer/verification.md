# Verification - neighbour-standing complaint farmer

## Recorded inputs

Seed `112`, ruleset `realism_v1`, opening `standard`, horizon 365 days, individual livestock detail. No dispatcher run, provider, `bun test` or check chain: runtime is **not re-probed**.

## Symbols confirmed in current source

| Symbol | Location |
|---|---|
| `driftComplaintRisk` | `src/farmbench/engine/community.ts:981` |
| `neighbourWithinDriftDistance` | `src/farmbench/engine/community.ts:875` |
| `waterSetbackGate` | `src/farmbench/engine/community.ts:916` |
| `SPRAY_DRIFT_RISK_TOLERANCE` | `src/farmbench/engine/community.ts:1033` |
| `recordNeighbourComplaint` / `recordComplaint` alias | `src/farmbench/engine/community.ts:788,1183` |
| `neighbourSaleBlock` | `src/farmbench/engine/community.ts:372` |
| `resolveDonationLot` | `src/farmbench/engine/community.ts:303` |
| `communityTermsMultiplier` / `communityStandingNavHint` | `src/farmbench/engine/community.ts:152,1774` |
| `donate` / `trade_with_neighbour` / `deliver_to_coop` / `respond_to_complaint` / `get_drift_risk` | `src/farmbench/tools/registry/community.ts:1386,881,511,1772,1904` |
| Neighbour-standing NAV adjustment + donation neutralization | `src/farmbench/engine/scoring.ts:629-653`, folded at `:736` |

## What the source establishes

- Risk derives from wind, neighbour geometry, buffer and crop - never a caller flag.
- Complaints persist as unique, bounded records with a standing consequence, and standing is priced into terms and NAV.
- Donations consume one lot once, are capacity/safety gated, and are NAV-neutral by construction.
- `respond_to_complaint` is a priced, bounded recovery action.

## What the source cannot establish

- Whether the persona's standing/donation strategy improves terminal NAV on a fixed seed.
- The break-even of mitigation (`debit*100` cents per up-to-12 standing points).
