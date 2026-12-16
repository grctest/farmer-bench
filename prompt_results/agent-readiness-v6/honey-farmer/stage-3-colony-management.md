# Stage 3 - Colony management

Goal: feed/water/treat/requeen/split/reposition and stand upkeep; inventory units, Varroa cost/efficacy, honey condemnation/withdrawal, queen recovery, split strength/id uniqueness, move stress, winter loss and actionable rejection recovery.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | one `manage_bees` entry with aliases (`honey_grade`, `extraction_plan`, `buyer_standing`, `dry_storage`, `clean_storage`, `forage_report`) | committed-artifact |
| Reachable | pass | requires living colonies; split gate needs queenright, >=10,000 bees, health >=50, no withdrawal, >=5 kg syrup and enough season | committed-artifact |
| Executed | pass | ten direct-charge chore actions record `choreCount`/`choreCapacityBound` against `APIARY_CHORE_PHASE_CAP` (8) | committed-artifact |
| Effective | pass | `updateColony` applies mite damage only above the shared threshold and recovers +1 health at/below it; winter feed deficit, starvation and smoke taint settle in `settleApiaryWinterAndStorage` | committed-artifact |
| Observable / recoverable | pass | `beeChoreBlocked` exposes the applicable rest action; contract/deposit states name enabling tools | committed-artifact |
| Settled / durable | pass | colony disposal/sale retire ids through the high-water mark; a colony reserved by an accepted contract is refused with `CONTRACT_REVIEW_REQUIRED` | committed-artifact |

## Trace

- Actions: `feed`, `water`, `treat`, `requeen`, `split`, `reposition`, `stand_upkeep`.
- Owner symbols: `registry-livestock-bees-actions.ts#manageBeesTreat`, `#manageBeesSplit`, `#manageBeesRequeue`; `src/farmbench/engine/bees.ts#updateColony`, `#settleApiaryWinterAndStorage` (`bees-winter-storage.ts`), `#splitReady`/`#deriveSplitReady`.
- Night caller: `createApiarySystem`.
- Invariants: `assertLivestock` apiary bounds (mite 0..1, placementFactor 0..2, queen recovery pairing).
- Ledger/NAV: treatment and feed costs, colony asset value.

## Findings

- **HNY-07 (Low)** `deriveSplitReady` is exported with no production caller; readiness must be re-derived elsewhere or shown from the gate.
