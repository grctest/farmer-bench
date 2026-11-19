# 02 — New tool-call and wiring gaps (F-11…F-15)

These were not in v1. Each is a concrete broken or missing wiring with fix and lat.md refs.

## F-11 — Zone crop stands are planted and harvested but never advanced (High)

**Evidence.** `engine/crop-zones.ts:372` `plantZone`, `:761` `harvestZone`, `:691` `replantZone` are wired through `engine/crop-zone-commit.ts` (`:17-24` imports; `:143,173,238` calls). But `advanceZoneTick` (`crop-zones.ts:504`) is called only by `advanceAllZones` (`:548-552`), and `advanceAllZones` has **zero callers** in `src/` — no tick system, scheduler pass, or tool handler invokes it. `[[spatial-realism#Field zones]]` documents `plantZone`/`advanceAllZones`/`harvestZone` as the zone lifecycle.

**Impact.** Under `realism_v1`, an agent can plant per-zone stands and harvest them, but nothing develops them between those events. Zone-level crop farming — the flagship realism feature — is a plant→harvest shell with no growth. Any zone-crop revenue the agent plans for has no simulated basis.

**Fix.** Call `advanceAllZones` from the agronomy tick for fields carrying zone stands (or from the scheduler's zone-commit path with the same thermal-time inputs as `advanceStandDayWithClimate`), gated on data presence so standard hashes stay identical. Add a realism-only test: plant two zones, advance N days, assert GDD/stage diverge by zone soil.

**Lat.md refs:** `[[spatial-realism#Spatial realism#Field zones]]`, `[[simulation#Simulation core#Tick ordering]]`, `[[crops#Crops and soil#Crop development]]`.

## F-12 — Owner illness/death/retirement lifecycle is unwired (Medium)

**Evidence.** `engine/owner-lifecycle.ts:54` `retireOwner`, `:86` `recordOwnerIllness`, `:118` `advanceOwnerIllnessDay`, `:133` `recordOwnerDeath` — the last three plus `illnessDaysRemaining` (`:31,70,113,122,129`) have **zero callers** in `src/`. `[[community-welfare#Community and welfare#Succession]]` describes retirement/illness as active non-terminal states and death as run termination; only `succession.ts#advanceSuccessionNight` is invoked (`engine/automation.ts:64`). Labor availability reads injury (`wellbeing-system.ts:415,446`; `labor-system.ts:175,262,465`; `scheduler/index.ts:146`; activation guard `registry-work-order-activation.ts:139`), never the illness seam.

**Impact.** In-scope effect: an illness state that should remove owner capacity can never occur or resolve, so the labor-availability model the agent plans against is incomplete. Out-of-scope part (succession transfer) is untouched per instructions.

**Fix.** Either drive `recordOwnerIllness`/`advanceOwnerIllnessDay` from the Night labour pass (seeded onset + deterministic recovery like injury) and have `isOwnerUnavailable` consider it, or remove the illness seam from `[[community-welfare]]` and the state union.

**Lat.md refs:** `[[community-welfare#Community and welfare#Succession]]`, `[[community-welfare#Community and welfare#Owner work capacity]]`, `[[state-seams#State seams#Herds, community, and compliance]]`.

## F-13 — Reflection mornings show a "morning" prompt with reflection-only tools (Medium, replaces F-04)

**Evidence.** Evening `end_phase` cascades night→morning and sets `reflectionPhase` (`runner/phase-advance.ts:228-244`; `runner/dispatcher.ts:1035-1043`). The provider loop has no reflection iteration (`providers/session.ts:473-489` iterates `DAY_PHASES` only; zero `reflect` references in `session.ts`). Next day, `sessionPhase()` returns `'reflection'` (`runner/dispatcher.ts:113-115`) with a 3-round budget (`:118-122`) and memory/`end_day`/`reflect`-only tools (`:379-389`), while the prompt is built for clock-phase morning (`providers/prompt.ts:172` area; provider loop `expected='morning'`). `end_day` in reflection clears the flag and resets `roundsUsed` to 0 (`runner/dispatcher.ts:884-909`), and scripted drivers handle it explicitly (`runner/scripted.ts:624-631`; `runner/lifecycle-drivers.ts:1036`).

**Impact.** Round budget is **not** stolen (v1's claim is corrected), but a model-driven agent faces a mismatched turn: a morning prompt, ~350 hidden tools, and no explanation. An agent that tries to farm instead of calling `end_day`/`reflect` burns its reflection rounds on rejections.

**Fix.** Include the reflection state in the prompt (e.g. "reflection pending: call `reflect` or `end_day`; farming tools unlock after"), or add a reflection iteration to `runProviderDay` before the morning loop. Regression test: force reflection, assert the next provider prompt names the reflection state and the full tool set returns after `end_day`.

**Lat.md refs:** `[[tools#Agent tools#Dispatcher sessions]]`, `[[agent-memory#Agent memory#Scratchpad lifecycle]]`, `[[providers#Providers#Session loop]]`, `[[runner-internals#Runner internals#Phase control and reflection]]`.

## F-14 — Same-name duplicate exports with divergent math (Medium)

**Evidence.**
- `gradeDiscountCents`: `engine/elevator.ts:259-267` (table lookup, aliased at `:267`) vs `engine/market-sale-paths.ts:24-34` (price×qty×rate, aliased at `:34`). The live sale path uses the latter (`tools/registry/logistics.ts:25,723-724`); the table version is in the unused-exports baseline. `[[marketing-channels#Marketing channels#Elevator and freight]]` presents the elevator table path as the settlement.
- `restPaddock`: `engine/grazing.ts:274-326` (rich version, aliased `:326`) vs `engine/housing.ts:368-392` (simpler, aliased `:392`; `:362-366` admits the richer one). Only the grazing version is imported (aliased, `tools/registry/housing.ts:10`).
- `transactionRoundTripLossCents`: identical arithmetic in three modules — `engine/transaction-friction.ts:340-349`, `engine/operational-rule-helpers.ts:21`, `engine/commercial-helpers.ts:82-88` — with comments admitting the duplication (`transaction-friction.ts:309-310`; `commercial-helpers.ts:73-80`). Live importers take different copies (`tools/registry/markets.ts:52` vs operational helpers).
- `BIN_PREP_MULTIPLIER_PREPPED/BAITED = 0.6/0.45` in both `engine/drying.ts:111-113` and `engine/storage-logistics.ts:15-17`.

**Impact.** An agent reading `[[marketing-channels]]` expects table discounts while the runtime applies rate discounts; any future edit to one copy silently forks sale math. Triple-defined slippage invites three different fee regimes.

**Fix.** Single owner per calculation: keep `gradeDiscountFromPriceCents` and delete/alias the table version (or vice versa with a migration note); keep grazing's `restPaddock` and remove housing's alias; collapse the round-trip loss into `transaction-friction.ts` with the other two as re-exports; import (not mirror) the bin-prep constants. Add a lint rule rejecting duplicate export names with different bodies.

**Lat.md refs:** `[[marketing-channels#Marketing channels#Elevator and freight]]`, `[[livestock-systems#Livestock systems#Housing and grazing]]`, `[[engine-support#Engine support utilities#Commerce and friction]]`.

## F-15 — Elevator table discount documented but unexecuted (Low)

**Evidence.** `[[marketing-channels#Marketing channels#Elevator and freight]]` cites `elevator.ts#gradeDiscountTableCents` in the settlement path. The function exists (`engine/elevator.ts:259-267`) but the live path (`tools/registry/logistics.ts:723-746,803-846`) prices grade via `gradeDiscountFromPriceCents` + `qualityAdjustedPriceCents`, and `gradeDiscountTableCents` sits in the unused-exports baseline. The rest of the elevator path (`buildSettlementTicket`, `elevatorSettlementCents`, `elevatorMoistureDisposition`, `sellSpotLot`) **is** wired, so this is a helper-level mismatch, not a missing settlement.

**Fix.** Either route the elevator ticket through the table discount or update `[[marketing-channels]]` to name the rate-based function as authoritative.

**Lat.md refs:** `[[marketing-channels#Marketing channels#Elevator and freight]]`, `[[crop-operations#Crop operations#Hauling and storage]]`.
