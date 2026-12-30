# 03 — Standing as credential, reputation

**Scope.** `COUNTERPARTY` and `get_reputation` keys, bounded standing changes,
repeated donations, no caller injection, observability and persistence.

**Stage verdict: Fully functional** (source-verified; minor reporting drift in
FB-L5/FB-L6).

## Trace

| Element | Exact source |
|---|---|
| Counterparty keys | `src/farmbench/engine/reputation.ts#COUNTERPARTY` — buyer/labour/regulator keys; no neighbour constant. Neighbour key is derived as `` `neighbour:${neighbourId}` `` by `recordCommunityReputation` and by `scenario.ts` seeding. |
| Read surface | `get_reputation` (`registry/community.ts`, order 83) special-cases the `neighbour:` prefix, resolves `findNeighbour`, and returns `score/standing` from `neighbour.standing`, `termsMultiplier = communityTermsMultiplier`, `band = communityStandingBand`, `counterpartyKind`. Without an id it returns `reputationReport` + `communityReport`. |
| Mutation | `src/farmbench/engine/community.ts#adjustNeighbourStanding` clamps to `COMMUNITY_MIN_STANDING..MAX` (0..100), records `lastInteractionYearIndex/Day`. `mirrorNeighbourStanding` also calls `recordCommunityReputation` → `adjustReputation` (`reputation.ts`) for the `neighbour:` key. |
| Donation gain | Product gift: `commitDonation(..., 8, 'product donated', ...)`. Cash gift: `gain = min(12, 2 + round(amountCents / 25_000))`. Applied gain capped by `100 - donationStandingPoints[neighbourId]`. |
| No caller injection | No handler argument is read for standing; the only standing writers are engine functions. |
| Band and pricing | `communityStandingBand`: ally ≥85, friendly ≥65, neutral ≥35, strained ≥15, else hostile. `communityStandingMultiplier = 0.95 + standing/1000`; `communityTermsMultiplier` moves ±0.001 per point from 50. |
| Observability | `communityReport` (`get_community`), `get_reputation`, `buildObservation.externalities.standingLedger`, `environmentalQuality.standingCents`. |
| Persistence | `FarmState.neighbours[].standing` and `FarmState.reputation` survive ticks, Night and year boundaries. |

## Evidence matrix

| Claim | Class |
|---|---|
| Donations move persisted standing by a bounded delta | source-verified |
| Repeated donations raise standing monotonically within a band | source-verified (50→58 neutral, →66 friendly) |
| Caller cannot set standing through tool args | source-verified |
| Two standing stores (neighbour, reputation) move together | source-verified |
| Donated standing is neutralised in NAV (`environmentalQualityBreakdown`) | source-verified |
| `standingGain` can overstate clamped gain | source-verified (FB-L5) |
| `pricedStanding` readout disagrees below standing 50 | source-verified (FB-L6) |
| Runtime delta on a fixed seed | not re-probed |

## Findings

FB-L5 (overstated `standingGain` at cap), FB-L6 (`pricedStanding` drift).
