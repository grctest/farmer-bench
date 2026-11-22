# Stage 5 — Settlement

Settlement is the strongest part of the loop mechanically: it fires on a real Night tick, mutates the contract to `settled`, records fulfillment, and posts a balanced `cash`/`livestock_sales` ledger entry. The defect is *what* it settles on — a field-stand presence check rather than flowering.

## What works

- `createApiarySystem` (`src/farmbench/engine/bees.ts:595-...`) is a real `TickSystem`, registered in standard runs via `src/farmbench/engine/systems.ts:167-168` with the apiary catalog supplied by `src/farmbench/engine/facade.ts:247`. [[lat.md/simulation#Tick ordering]]
- Settlement runs inside the tick's `night` phase for any accepted contract of the current year once `completedClock.day >= contract.endDay` (`bees.ts:964-972`). It is a real state transition: the returned contract gets `status: 'settled'`, `fulfilledColonies`, `settlementCents`, `pollinationDelivered`, and a `calibratedFeeBandCentsPerHive` echo (`:1005-1019`); `state.apiaryContracts` is written back at `:1109`.
- `deliveredColonyIds` (`bees.ts:973-989`) checks that the colony is briefed to an existing field with a live crop stand of a pollination-sensitive crop and that the colony is alive. The seam comes from a real tool path (`plan_move` → `place`/`reposition`, `src/farmbench/tools/livestock/registry-apiary-upkeep.ts:156-246` and `registry-livestock-bees-actions.ts:41-205,994-1110`), so delivery is reachable, not a stub.
- Full fee is `contract.feeCentsPerHive × fulfilledColonies` (`bees.ts:991-993`); safe-integer guards at `:999-1003` and `:1021-1023` prevent silent overflow.
- `derivedApiaryBuyerStanding` (`bees.ts:139-171`) is recomputed from the settled set and stamped onto every apiary entry (`:1024-1031`), so delivery history affects a persisted standing band.
- Cash actually moves: `postLedgerEntry` debits `cash` and credits `livestock_sales` for `pollinationRevenueCents` (`bees.ts:1032-1050`), with `finance.cashCents` derived from the ledger. The booking-fee-only path is unit-tested (`tests/unit/engine/bees.test.ts:647-706`, asserting `+2_500` cents for two hives at 25%).

## What is broken or missing for an AI agent

- **The delivery test is presence, not bloom.** (See stage 4.) `field?.cropStand !== undefined && pollinationSensitivity(...) > 0` (`bees.ts:980-981`) is the whole agronomic condition. There is no `stage`, no GDD, no window-overlap, and no check that the crop was planted before or during the rental. Full fee is therefore available to any agent that plants a sensitive crop and briefs a live hive to the field — which is exactly the non-timing strategy the prompt wanted to rule out.
- **No full-fee test exists.** `tests/unit/engine/bees.test.ts` covers rental exclusion (`:586-645`) and the booking-fee fallback (`:647-707`) but never asserts a `pollinationDelivered: true` / full-fee result. The central success path is untested, so regressions in seam/delivery wiring would not be caught. [[lat.md/testing#Tests]]
- **Standing miscounts next-year contracts.** `derivedApiaryBuyerStanding` counts `missedContracts` as `status === 'accepted' && endDay < state.clock.day` with **no `yearIndex` check** (`bees.ts:147-150`). An accepted contract for next year with `endDay = 240` is wrongly scored as "missed" once the current year passes day 240, and that standing is embedded in the observation via `ApiaryObservation.buyerStanding` (`observe.ts:760`).
- **Settlement timing is an all-at-once snapshot.** Delivery is evaluated once, on the first Night at/after `endDay`; nothing accumulates overlap across the window. A stand that is `flowering` for one day and bare for the rest is indistinguishable from one flowering throughout.
- **No reconciliation output to the agent.** The settlement writes `settlementNote` only for the zero-delivery case (`bees.ts:1013-1018`); a full-fee contract carries no explanation of *why* it was considered delivered, so an agent cannot audit or improve its timing from the result.

## How to fix

- Gate `fulfilledColonies` on an accumulated `bloomOverlapDays > 0` as described in stage 4; keep the colony-liveness and seam checks as necessary conditions.
- Add the missing full-fee integration test (flowering stand + briefed live colony) and a counterfactual test (same setup, `vegetative` stand → booking fee) in `tests/unit/engine/bees.test.ts`.
- Add `contract.yearIndex === state.clock.yearIndex` to the `missedContracts` filter in `derivedApiaryBuyerStanding` (`bees.ts:147-150`).
- Emit a `settlementNote`/`deliveryBasis` for full-fee contracts naming the bloom overlap days and fee computation, and surface it through `inspect_contracts`.

## Evidence

Source-verified: `bees.ts:139-171,595-... ,620-624,964-1020,1024-1031,1032-1050,1109`; `systems.ts:167-168`; `facade.ts:247`; `registry-apiary-upkeep.ts:156-246`; `registry-livestock-bees-actions.ts:41-205,994-1110`; `tests/unit/engine/bees.test.ts:586-707`; `observe.ts:760`.
