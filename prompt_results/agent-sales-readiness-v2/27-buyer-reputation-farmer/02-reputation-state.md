# Stage 2 - Reputation state: is `COUNTERPARTY` real, observable, changeable state?

**Intent (docs).** `lat.md/community-welfare.md#Counterparty reputation`: "`COUNTERPARTY` names
counterparties, and `reputationPriceMultiplier` plus `reputationTermsMultiplier` price trust ...
Scores are bounded ... banded by `reputationBand`, and moved on defaults by
`recordDefaultReputation`." `lat.md/invariants.md` says the hub validates the community seam.

## The state

- `src/farmbench/engine/reputation.ts#COUNTERPARTY` (lines 16-40) is a closed string table:
  `elevator`, `elevator-staff`, `processor`, `landlord`, `vet`, `agronomist`, `crop_consultant`,
  `nutritionist`, `contractor`, `beekeeper`, `workers`, `regulator`, `coop`, `coop_contract`,
  `input_supplier`.
- The record shape is `CounterpartyReputationState` in
  `src/farmbench/engine/state/community-state.ts` (lines 36-49): `score`, `defaults`,
  `violations`, `lastUpdateYearIndex/lastUpdateDay`, `lastReason`, stored on the optional
  `FarmState.reputation` seam (`state/types.ts` line 502).
- `src/farmbench/engine/scenario.ts#buildStartingState` (lines 811-815) seeds every
  `COUNTERPARTY` value plus the named landlord and one `neighbour:<id>` key at score 50 through
  `src/farmbench/engine/reputation.ts#createReputationState`.
- `src/farmbench/engine/state/invariants-community.ts#assertReputation` (lines 200-232) requires
  unique non-empty ids, integer `score` in 0..100, non-negative `defaults`/`violations`, a valid
  day and a string reason. It runs from `assertStateInvariants` at the Night close.
- Scores are clamped by the private `clampScore` (reputation.ts lines 529-535), so a write cannot
  leave the band.

## Observability

`get_reputation` (`src/farmbench/tools/registry/community.ts`, order 83) returns
`reputationReport(state)` for the whole graph, or one counterparty with its band. The observation's
`reputation` array lists the same records (Stage 1). Bands: `trusted >= 85`, `good >= 65`,
`neutral >= 35`, `watch >= 15`, else `blacklisted`
(`src/farmbench/engine/reputation.ts#reputationBand`).

## Changeability

There is no direct "set reputation" tool; the agent moves scores only through real events:

| Writer | Key | Effect |
|---|---|---|
| `recordSaleReputation` (reputation.ts 252-259) | sale buyer key | +1, or +2 at >= 50,000c |
| `recordDefaultReputation` (262-274) | contract buyer / lender | -25, or -30 above 100,000c lost |
| `recordViolationReputation` (277-300) | `regulator` | -4 (severe -12), once per kind per day |
| `recordProcessorStanding` (307-337) | processor key + legacy | welfare/processor deltas |
| `recordInputSupplierStanding` (390-420) | supplier key + legacy | +-1 per settled/cancelled order |
| `recordCommunityReputation` (444-458) | `neighbour:<id>` | neighbour deltas |
| `adjustReputation` (196-249) | any | base writer used by all above |

Probe (`seed 1`, dispatcher): calling `adjustReputation(state, 'elevator', score - 50, ...)`
before a `sell_spot` call changed the settled unit price 446 -> 460 -> 474 -> 483 cents for scores
20/50/80/100 (Stage 3). The write is durable in the run state and reaches pricing.

## Gaps

- **Key split.** `src/farmbench/engine/buyer-standing.ts#standingKeyForBuyer` (lines 62-79) folds
  `spot_elevator` and `elevator-staff` onto `elevator` for every standing read, while
  `getCounterpartyReputation` only resolves the `landlord` alias - so direct `adjustReputation`
  calls write the literal id. The deferred-pay probe wrote `spot_elevator: 0` while `elevator`
  stayed `50` (Stage 5/6, finding F3).
- **Dead aliases.** `updateReputation`, `getReputation`, `reputationScore`, `defaultReputation`
  and `priceMultiplierForReputation` (`src/farmbench/engine/reputation.ts` lines 538-546) have no
  caller anywhere outside the module (finding F9).

## Verdict

**Works.** The graph is real, seeded, bounded, invariant-checked and observable. The write-key
inconsistency is filed against the default path (F3).
