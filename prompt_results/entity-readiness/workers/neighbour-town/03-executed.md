# Standing and effect

## Scope

Verify `DEFAULT_REPUTATION_SCORE = 50`, `reputationBand`, `reputationPriceMultiplier`, `reputationTermsMultiplier` and `adjustReputation` change real price, terms or service fees from `neighbour-town`'s persisted standing, not a caller label.

## Evidence matrix

| Gate | Required fact | Source | Evidence |
|---|---|---|---|
| Neutral baseline | `DEFAULT_REPUTATION_SCORE = 50` | `src/farmbench/engine/reputation.ts:65` | `source-verified` |
| Bands | `reputationBand` 85/65/35/15 thresholds | `reputation.ts:93-100` | `source-verified` |
| Price multiplier | `reputationPriceMultiplier` = 0.95 + score/1000 | `reputation.ts:103-106` | `source-verified` |
| Terms multiplier | `reputationTermsMultiplier` = 0.9 + score/500 | `reputation.ts:109-111` | `source-verified` |
| Service multiplier | `reputationServiceFeeMultiplier` = 2 − price | `reputation.ts:119-121` | `source-verified` |
| Bounded writer | `adjustReputation` clamps 0..100, rejects empty id / non-finite delta | `reputation.ts:196-248` | `source-verified` |
| Community multipliers | `communityStandingBand` / `communityStandingMultiplier` / `communityTermsMultiplier` | `src/farmbench/engine/community.ts:135-160` | `source-verified` |
| Town trade price | `trade_with_neighbour` prices `base_price × standingMultiplier` but refuses `kind: town` | `registry/community.ts:920-937,948-952` | `source-verified` |
| Town priced consumer | none: only `averageCommunityStanding` (agritourism) and per-neighbour NAV conduct | `engine/diversified-enterprises.ts:680-684`; `engine/scoring.ts:657-677` | `source-verified` |
| NAV neutraliser | donated standing removed before NAV pricing | `community.ts:445-454`; `scoring.ts:663-675` | `source-verified` |
| Caller label guard | no tool accepts `standing`/`band`; schema closed | `tools/registry.ts:455-480`; `runner/tool-validation.ts:252-335` | `source-verified` |

## Trace

- **Public tools touching standing:** `donate` (+8 product / min(12, 2+floor(amount/25000)) cash), `return_equipment` (+5 on time), `respond_to_complaint` (+min(12, debit)), `file_complaint` (negative), `share_equipment` (0 on lend, +5 on return). `get_community` / `get_reputation` are the reads.
- **Registration:** `communityToolEntries` (`registry/community.ts`), orders 83–91; one entry each; phases `*` or `M/A/E`; no `available` predicate or `prerequisite`.
- **Handler → engine mutation:** `donate` → `commitDonation` → `mirrorNeighbourStanding` → `adjustNeighbourStanding` (clamped 0..100, writes `lastInteraction*`) + `recordCommunityReputation` (writes `neighbour:neighbour-town`).
- **Multiplier effect (town):** `neighbourPriceCents` is called only inside `trade_with_neighbour`, which rejects `kind: town`; `pricedSprayStandingMultiplier` reads `nearestSensitiveNeighbour`, which is `neighbour-creek` at 0.4 km rather than the town at 2.5 km; `averageCommunityStanding` includes the town and feeds agritourism gross revenue (`diversified-enterprises.ts:680-684`). Net: town standing has **no direct transaction price/terms/service-fee consumer** (TWN-M1). It moves the farm-wide average and the NAV conduct book.
- **NAV/ledger:** `environmentalQualityBreakdown.standingCents` iterates `neighbours[]` and prices `(standing − min(donatedPoints, standing) − 50) × 400`; a donation raises `standing` and `donationStandingPoints` equally, so a donated point books **no** NAV credit. `scoreFarmRun` folds that in (`scoring.ts:1408`).
- **Scheduler/Night:** no Night pass re-prices neighbour standing; `resetFoodBankIntake` preserves `donationStandingPoints` across the year boundary, so neutrality persists.
- **Persisted state / invariants:** `NeighbourState.standing` (int 0..100, `assertNeighbours`), `ReputationState.counterparties['neighbour:neighbour-town']` (int 0..100, `assertReputation`). No invariant couples the two stores (`invariants-community.ts` has no neighbour↔reputation equality check), so only `mirrorNeighbourStanding` keeps them synchronous.
- **Observation/alert:** `get_community` prints `standing` and `band`; observation prints `standing` (no band).
- **Exact symbols:** `DEFAULT_REPUTATION_SCORE`, `reputationBand`, `reputationPriceMultiplier`, `reputationTermsMultiplier`, `reputationServiceFeeMultiplier`, `adjustReputation`, `communityStandingMultiplier`, `communityTermsMultiplier`, `adjustNeighbourStanding`, `pricedStandingPoints`.

## Status

- Executed: **partial** — the writers and persisted standing are real and bounded; the town's standing does not drive a town-specific price/terms/service fee.
- Evidence class: `source-verified`
- Runtime probe: not performed
