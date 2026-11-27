# Stage 4 — Forced treatment

**Prompt requirement:** does treating with honey on the hive really condemn lots and dock standing?

## What works

- `manageBeesTreat` with `force: true` and honey on the hive zeroes `colony.honeyKg`, sets `chemicalResidueViolation`, computes condemned value from the catalog `honey_extracted` price, and posts a balanced `losses`/`inventory` entry (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:531-541,569-599,617-635`). This is a real destruction of on-hive honey, not a warning.
- The standing hit is computed from `forcedTreatmentStandingHit() = 5` (`operational-rule-helpers.ts:38-55`), persisted as `buyerStanding.score` and `forcedTreatmentPenalty` on the apiary entry and `forcedTreatmentPenalty` on the apiary seam (`registry-livestock-bees-actions.ts:551-598,636-643`).
- Because force also sets `chemicalResidueViolation: true`, `derivedApiaryBuyerStanding` counts a residue violation and `buyerStanding` subtracts 18 points (`specialty-contracts.ts:98-131`; `apiary-quality.ts:456-509`) — a persistent standing consequence reaching honey price band and channel capacity.
- `get_bee_treatment_guard` reports `condemns` from the live `supersOn`/honey state and `standingHit: 5` (`tools/livestock/bees.ts:45-73`).

## What is broken / missing for an AI agent

- **The advertised 5-point hit does not persist.** `createApiarySystem` calls `withDerivedApiaryStanding` at the end of every tick (`bees.ts:1384-1388`), which overwrites every `buyerStanding` with `derivedApiaryBuyerStanding` (`specialty-contracts.ts:133-143`). That function never reads `forcedTreatmentPenalty`. The effective lasting penalty is 18 (residue), not 5; the tool result's `standingHit: 5` and returned standing are stale after one phase tick.
- `forcedTreatmentCondemnsLot` is named as if it condemned a *lot*, but it is a pure `supersOn => boolean` predicate (`operational-rule-helpers.ts:93-96`). No `honey_extracted` inventory lot is flagged or rejected at `sell_product`; only on-hive honey is destroyed and the hive withdrawal clock gates sales.
- `get_bee_treatment_guard`'s `standingHit: 5` misleads the agent about the actual 18-point band/capacity consequence (54→36 `watch`, 100 lb cap in the prior audit's numbers; same derivation holds in current source).

## How to fix

1. Feed `forcedTreatmentPenalty` into `derivedApiaryBuyerStanding` (add the seam/entry penalty to the score) so the published 5-point hit persists, or delete it and report only the 18-point residue penalty consistently.
2. Stamp a `condemned` flag on matching `honey_extracted` lots in `manageBeesTreat` and reject them at `sell_product` with a dedicated code, or rename the helper to `forcedTreatmentCondemnsSupers`.
3. Make the guard report the effective standing delta from `derivedApiaryBuyerStanding`, not the raw constant.
