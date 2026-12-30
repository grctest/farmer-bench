# Stage 3 — Standing and effect (Executed gate)

## Scope

Verify `DEFAULT_REPUTATION_SCORE = 50`, `reputationBand`, `reputationPriceMultiplier`,
`reputationTermsMultiplier`, `adjustReputation` and the community standing multipliers read and
change real price/terms from `neighbour-creek`'s **persisted** standing, not a caller label.

## Symbols and behaviour (`source-verified`)

| Symbol | File:line | Behaviour |
|---|---|---|
| `DEFAULT_REPUTATION_SCORE` | `engine/reputation.ts:64` | 50; neutral baseline for an unseen counterparty |
| `reputationBand` | `engine/reputation.ts:104-112` | 0..100 → trusted/good/neutral/watch/blacklisted |
| `reputationPriceMultiplier` | `engine/reputation.ts:121-125` | `0.95 + score/1000` (0.95..1.05, neutral 1.0) |
| `reputationTermsMultiplier` | `engine/reputation.ts:127-129` | `0.9 + score/500` (0.90..1.10) |
| `adjustReputation` | `engine/reputation.ts:196-241` | clamps score 0..100, writes `state.reputation.counterparties[key]`, stamps `lastUpdateYearIndex/Day/Reason`; throws on empty id or non-finite delta |
| `recordCommunityReputation` | `engine/reputation.ts:444-458` | writes the `neighbour:<id>` key through `adjustReputation` |
| `communityStandingBand` | `engine/community.ts:135-143` | ally ≥85, friendly ≥65, neutral ≥35, strained ≥15, hostile |
| `communityStandingMultiplier` | `engine/community.ts:146-148` | `0.95 + standing/1000` (0.95..1.05) |
| `communityTermsMultiplier` | `engine/community.ts:154-158` | `1 - (standing-50)/1000` (50 → 1.0, 100 → 0.95, 0 → 1.05) |
| `adjustNeighbourStanding` | `engine/community.ts:553-577` | clamps neighbour `standing` 0..100 and stamps `lastInteractionYearIndex/Day`; unknown id returns state unchanged |
| `recordNeighbourComplaint` | `engine/community.ts:791-848` | applies `complaintStandingDelta`, mirrors the *applied* (post-clamp) delta into the reputation graph |

## Where the persisted standing is consumed

Consumed by state-derived reads (never a caller argument):

1. **`get_reputation('neighbour:neighbour-creek')`** returns `neighbour.standing` as `score` and the
   actual `communityTermsMultiplier(neighbour.standing)` (`registry/community.ts:448-465`).
2. **`pricedSprayStandingMultiplier`** (`tools/work-order-planning.ts:559-563`) takes
   `nearestSensitiveNeighbour(state)` (→ `neighbour-creek`, 0.4 km, sensitivity 1.0) and returns
   `communityStandingMultiplier(standing)`. It is stamped on a spray order only when the run config
   flag `sprayStandingPricingEnabled` is true (`registry-work-orders.ts:843-847`, `run-config.ts:342-345`),
   and applied to the consumed chemistry value in `crop-operations.ts:947-949`.
3. **NAV conduct bucket** (`engine/scoring.ts:656-679`): each neighbour contributes
   `(pricedStanding - 50) * STANDING_CENTS_PER_POINT (400)` cents into
   `environmentalQualityBreakdown` (donations neutralised first). This runs on every scored run.
4. **Average community standing** (`community.ts:347-357`) → `communityReport.band`,
   `communityConduct` (`observe-views.ts:3107`) and the agritourism revenue multiplier
   (`diversified-enterprises.ts:680-683`).
5. **Drift complaint risk** uses `neighbour.distanceKm`, `bearing`, `sensitiveCrop`/`waterBody`
   (`community.ts:1007-1041`), i.e. persisted facts, and weights `water_body` sensitivity at 1.0.

## Is any of this caller-forged?

- No public tool accepts a standing, band or score argument; `file_complaint.magnitude` is clamped
  to `[0.5, 1.5]` (`clampComplaintMagnitude`) and converted by the event band (drift 0.25..0.75,
  midpoint 0.5) into a bounded debit.
- `get_drift_risk` accepts `windMs`/`windDirectionDeg`/`distanceToSensitiveM`, but the handler
  discards them into `ignoredArgs` and prices from `dailyWeather(seed, day)` (`registry/community.ts:1959-1990`).
- `adjustReputation` throws on an empty counterparty id or non-finite delta; `assertCommunity`
  rejects persisted standing outside 0..100 or non-integer (`invariants-community.ts:47-50`).

## Gate result

**Executed — pass (source).** Validation → handler → bounded state mutation → persisted reads is a
complete chain. Two caveats are recorded separately:

- **NC-M2**: for a `water_body` the *priced* standing multiplier is opt-in
  (`sprayStandingPricingEnabled` default false); the only default economic consequence is the NAV
  conduct bucket (±400c per point) and the community-average channel.
- **NC-M3**: `get_reputation('neighbour-creek')` (no prefix) reports the default 50 because
  `getCounterpartyReputation` falls back to `defaultCounterpartyReputation()` for an unseeded key.

No runtime dispatcher probe was performed; the chain is source-verified only.
