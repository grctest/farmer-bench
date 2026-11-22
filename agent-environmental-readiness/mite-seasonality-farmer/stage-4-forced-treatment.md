# Stage 4 — Forced treatment: does treating with honey on the hive condemn lots and dock standing?

This stage asks whether bypassing the supers guard with `force: true` really destroys honey and damages the honey buyer relationship, as the helpers in `operational-rule-helpers.ts` advertise ([[lat.md/engine-support#Engine support utilities#Rules and calibration]]).

## What works — the helpers are live, not dead code

- `forcedTreatmentCondemnsLot(supersOn)` and `forcedTreatmentStandingHit()` (`src/farmbench/engine/operational-rule-helpers.ts:94-95,53-55`; `FORCED_TREATMENT_STANDING_HIT = 5` at `:39`; `forcedTreatmentCondemnedKg` at `:42-50`) **are** called in production: `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesTreat` imports them at lines 14-18 and uses them in its forced branch. (They are also re-exported in `src/farmbench/public/engine.ts:500-519` and `engine-misc.ts:97-100`.) Unlike other advisory helpers in this codebase, this loop is wired.
- With `force: true` and honey on the hive, `manageBeesTreat` calls `forcedTreatmentCondemnedKg(colony.honeyKg, honeyKg > 0)`, then:
  - zeroes `colony.honeyKg` and sets `chemicalResidueViolation: true` on the colony;
  - values the condemned honey from `honey_extracted` catalog price (`kg × 2.2046 × cents/lb`) and posts a balanced `losses` / `inventory` ledger entry (`Condemned honey: colony … (forced treatment)`);
  - computes `buyerStanding` from contract counters, subtracts `forcedTreatmentStandingHit()` (5 points), clamps to 0–100, maps to a band, and persists `buyerStanding` on the apiary entry;
  - returns `condemnedHoneyKg`, `condemnedValueCents`, `standingHit`, and the new standing in result data.
- The standing hit has a real economic channel: honey sale uses the worst apiary `buyerStanding.band` to pick a channel capacity (`preferred 2000 lb`, `reliable 500 lb`, `watch 100 lb`, `suspended`, via `buyerChannelGate` in `src/farmbench/tools/livestock/registry-livestock-sales.ts:457-512`) and a price multiplier (`:555`). [[lat.md/marketing-channels#Marketing channels#Direct channels]] and [[lat.md/community-welfare#Community and welfare#Counterparty reputation]] describe exactly this standing-to-terms coupling.

## What is broken or inconsistent

- **The explicit −5 standing hit is overwritten on the next apiary tick.** At the end of every `createApiarySystem` run, `apiary = apiary.map(entry => ({ ...entry, buyerStanding: derivedStanding }))` (`src/farmbench/engine/bees.ts:1024-1028`). `derivedApiaryBuyerStanding` (`bees.ts:140-171`) recomputes the score from contracts and `chemicalResidueViolation`, not from the persisted hit. Starting score with no contracts is `50 + 0 + min(20, 1×4) = 54` → `reliable` (`apiary-quality.ts#buyerStanding:226-260`). The forced −5 would make it 49 (still `reliable`); the recalculated residue penalty is `−18` → 36 → `watch`, capping the channel at 100 lb. So the *published* hit (5) and the *effective* residue penalty (18) disagree, and the returned `buyerStanding` in the treat result is only valid until the next phase tick.
- **"Condemns lot" is on-hive honey, not a stored inventory lot.** The handler zeroes `apiaryEntry.colony.honeyKg`; it does not find or mark any `state.inventory` `honey_extracted` lot. A lot extracted before the forced treatment remains in inventory and is still saleable — the sale-side residue gate checks only `matchingWithdrawalActive(state.livestock, ...)` (`registry-livestock-sales.ts:275-280`; `src/farmbench/engine/food-safety.ts:62-74`), never `apiary[].honeyWithdrawalUntilTick`. [[lat.md/compliance-trade#Compliance and trade integrity#Food safety]] promises withdrawal-and-lot gates, but the apiary half is enforced only at harvest (`registry-apiary-harvest.ts:45-63`).
- **No enabling guidance in observation.** Nothing warns the agent that forcing with supers on triggers a published 5-point hit plus a larger residue-driven downgrade before it chooses `force: true`; the standing data only appears after the fact.

## Fix pointer

See F-07 and F-08 in [findings-and-fixes.md](findings-and-fixes.md): persist the standing hit as an explicit input in `derivedApiaryBuyerStanding` (or stop overwriting it), align the 5-point hit with the residue penalty, and either mark stored honey lots as condemned or document that condemnation is on-hive-only and gate the sale path accordingly.
