# Findings and fixes — pollination-contract-timing farmer

Severity-ranked findings from a source-verified audit of the pollination-contract timing loop. Every section-4 symbol was opened in source and its callers traced across `src/`, the tool registry, the apiary tick system, work orders, observation, and `tests/`. The intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO reading ...` / `CouldntReadCurrentDirectory` failures on `src/**`, the working directory, and every available `bun` binary; no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Settlement never consults `stageForGdd`/crop stage or rental-window overlap; full fee pays for a non-flowering stand. | 4, 5 |
| F-02 | **Critical** | Offers come from a fixed catalog nectar-season window `[60,240]`, not crop flowering; the agent has no window to time. | 2 |
| F-03 | **Critical** | No fixed seed is profitable, no pollination driver exists, and the $50/hive fee cannot move NAV. | 7 |
| F-04 | **High** | No observation ties the rental window to crop bloom or reports settlement risk; `inBloom` is a static calendar decoy. | 1, 6 |
| F-05 | **High** | No test asserts full-fee delivery and no bloom-vs-control counterfactual exists; the success path is unverified. | 5, 7 |
| F-06 | Medium-High | Full-fee delivery requires an undocumented `plan_move`→`place`/`reposition` seam; placement is once-only and `forage` is a no-op. | 3, 5 |
| F-07 | Medium | `requiredHivesPerAcre` never sizes a contract; offers/contracts carry no `fieldId`/`cropId`; offer recomputation races. | 2, 3 |
| F-08 | Medium | Fee and `POLLINATION_BOOKING_FEE_SHARE = 0.25` are uncalibrated; buyer standing miscounts next-year contracts. | 6, 7 |
| F-09 | Low | Wrapped nectar windows are handled inconsistently; full-fee settlements emit no delivery rationale. | 2, 5 |
| F-10 | Info (works) | Tool routing, seeded offers, contract state, colony reservation, real settlement and booking fallback, flowering-gated crop benefit, 1460-tick clock. | all |

---

## F-01 — Critical — settlement ignores flowering and window overlap

- **Evidence:** `createApiarySystem`'s settlement (`src/farmbench/engine/bees.ts:964-1020`) gates delivery on `seam.fieldId` + `field.cropStand !== undefined` + `pollinationSensitivity(cropId) > 0` + a live colony (`:973-989`). It does not import or call `stageForGdd`, never reads `field.cropStand.stage`, and never compares `[startDay,endDay]` with a flowering interval. The only `stage` in `bees.ts` is an unrelated residue-audit field at `:115`. By contrast the crop-yield path *is* flowering-gated at `src/farmbench/engine/agronomy.ts:731-744`. `stageForGdd` (`src/farmbench/engine/phenology.ts:211-225`) sets `flowering` at GDD fraction `[0.5,0.7)` (`:222`). [[lat.md/livestock#Apiary]] [[lat.md/crops#Crop development]]
- **Effect:** a contract can settle at full fee (`bees.ts:991-993`) with a target crop in `vegetative`, `mature`, or `failed` stage, or one whose bloom lies entirely outside the rental window. The persona's core premise — misalignment collapses settlement — is false; timing skill cannot change payout.
- **Fix:** in `bees.ts` settlement, accumulate per-contract `bloomOverlapDays` by checking `field.cropStand.stage === 'flowering'` on each tick within `[startDay,endDay]` (reuse `stageForGdd` from `phenology.ts:211-225`), and require `bloomOverlapDays > 0` for `fulfilledColonies`. Persist the accumulator on `ApiaryPollinationContract` (`bees.ts:123-137`), surface it via `inspect_contracts`, and add a seeded integration test: same briefed live colony on a `flowering` vs `vegetative` stand must pay full vs booking fee.

## F-02 — Critical — offers follow a nectar-season window, not crop flowering

- **Evidence:** `nextPollinationOffer` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:24-77`) reads only `context?.catalog?.apiary.colony` (`:28`) and copies `nectar_season_start_day`/`nectar_season_end_day` into `startDay`/`endDay` (`:69-70`) and into the `offerId` (`:67`). The catalog values are `60`/`240` (`src/farmbench/catalog/data/apiary/apiary.json:14-15`). No field, `cropStand`, GDD, or `stageForGdd` reference exists in the function.
- **Effect:** the only offer is a fixed seasonal window with a flat seeded fee; an agent cannot "accept rentals timed to crop bloom" because there is no crop-linked offer to choose. [[lat.md/events-markets#Contracts and futures]]
- **Fix:** derive offers from each pollination-sensitive `cropStand`'s projected flowering window (from `gddAccrued`/`gddTarget` and `stageForGdd`), emit one offer per crop/field with `startDay`/`endDay` around bloom, and add `fieldId`, `cropId`, `expectedFloweringWindow` and `settlementRisk` to `PollinationOffer` (`registry-apiary-contracts.ts:14-21`). Keep the nectar season only as a fallback and label it as such.

## F-03 — Critical — no profitable seed, no pollination driver, fee too small to matter

- **Evidence:** `docs/reference/scripted-year-baseline.json:14-45` records `profitCents` −5,634,594 / −5,100,325 / −4,928,778 (seeds 1/2/3), all `profitable:false`. `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] confirm no profitability floor. Max apiary rental revenue is 30 hives × 5000 cents = $1,500 (`apiary.json:8-9`). `src/farmbench/runner/scripted.ts` has no contract actions; `src/farmbench/runner/lifecycle-drivers.ts:610` only calls `manage_bees action=inspect`.
- **Effect:** even flawless timing cannot make the apiary profitable, and no published score band tests the persona end-to-end.
- **Fix:** after F-01/F-02 land, add a `pollination_contract_timing` lifecycle driver (establish → plant target → accept aligned offer → `plan_move`+`place` → settle) publishing fixed-seed scores; add an aligned-vs-misaligned NAV counterfactual; recalibrate fee, booking share and fixed costs and enforce a published profitability floor in `scripts/check-reference-year.ts` / V-gates. [[lat.md/validity#Calibration and performance]]

## F-04 — High — no overlap view or settlement-risk observation

- **Evidence:** `buildObservation` has no `apiaryContracts` slice; its contract deadline loop reads only `state.market?.contracts` (`src/farmbench/engine/observe.ts:1711-1734`). `ApiaryObservation.inBloom` (`:762`) calls `apiaryBloomActive` (`bees.ts:390-400`), a static `APIARY_BLOOM_CALENDAR` check, not `cropStand.stage`. `bloomBonusForField` (`src/farmbench/engine/apiary-quality.ts:419-458`) likewise uses a static `BLOOM_CROPS` id list + `hasStand` (`:439-449`) and only scales honey nectar (`bees.ts:720-743`). `visibleProfitOpportunities` lists bees only as "Manage hives and sell honey" (`profit-opportunities.ts:138-143`). [[lat.md/tools#Observations]]
- **Effect:** the agent sees field stage via `get_field_status` (`observe.ts:685`) and windows via `inspect_contracts`, but nothing joins them or warns of settlement risk; `inBloom` can actively mislead.
- **Fix:** add a `pollinationContracts` observation slice with `startDay`/`endDay`, `bloomOverlapDays`, `expectedSettlementCents` and `settlementRisk`; derive a field-linked `bloomingFieldIds` from `stage === 'flowering'` and keep calendar `inBloom` only as labelled honey advice; add a `bloomMismatch` alert with `enablingTool: 'manage_bees'` and exact `plan_move`/`accept_contract` arguments.

## F-05 — High — success path and counterfactual untested

- **Evidence:** `tests/unit/engine/bees.test.ts` covers rental exclusion (`:586-645`) and booking-fee settlement (`:647-707`) but never asserts `pollinationDelivered: true` or full-fee `settlementCents`; no test sets up a seam + flowering stand + full delivery. No bloom-vs-control NAV test exists. [[lat.md/testing#Tests]]
- **Effect:** the central claim "aligned flowering pays the full fee" is unverified; wiring regressions in the seam/delivery path would not fail CI.
- **Fix:** add two tests in `tests/unit/engine/bees.test.ts`: (1) briefed live colony + `flowering` sensitive stand → `status:'settled'`, `pollinationDelivered:true`, `settlementCents === feeCentsPerHive`; (2) identical setup with `vegetative` stand → booking fee after F-01. Add a season-level counterfactual comparing NAV.

## F-06 — Medium-High — full-fee delivery reachability is undocumented and brittle

- **Evidence:** `deliveredColonyIds` needs `apiarySeams.fieldId` (`bees.ts:973-989`). That seam is written only through `planHiveMove` (`src/farmbench/tools/livestock/registry-apiary-upkeep.ts:156-246`) and `manageBeesPlace`/`manageBeesReposition` (`registry-livestock-bees-actions.ts:41-205,994-1110`), with `requireStandPlan` returning `STAND_PLAN_REQUIRED` + `enablingTool` (`:118-149`). `manageBeesPlace` refuses a second placement once `placementConfigured === true` (`:55-61`); `manageBeesForage` returns state unchanged with only a computed index (`:1287-1334`). [[lat.md/tool-domains#Bee and apiary actions]]
- **Effect:** an agent that uses the intuitive `manage_bees action=forage` to "assign hives to a field" gets no seam and collapses to 25% at settlement; re-briefing requires discovering `reposition`.
- **Fix:** have `accept_contract` return the exact `plan_move` and `place` arguments in its success data and bind the contract id/field automatically; make `forage` either write the seam or explicitly read-only with `enablingTool: 'plan_move'`; allow re-briefing through `place` (or document `reposition` in the rejection).

## F-07 — Medium — contract sizing and target are not modelled; offer recomputation races

- **Evidence:** `requiredHivesPerAcre` (`bees.ts:381-383`) is used only by `pollinationFactor` (`bees.ts:403-428`, `agronomy.ts:733-742`), never by `accept_contract` (`registry-apiary-contracts.ts:121-190`) or settlement (`bees.ts:991-998`). Neither `PollinationOffer` (`:14-21`) nor `ApiaryPollinationContract` (`bees.ts:123-137`) has `fieldId`/`cropId`. `accept_contract` recomputes `nextPollinationOffer` (`:124`) and requires an exact id match (`:125`), so crossing day 60 between `offers` and `accept_contract` yields `POLL-1-60-240` instead of `POLL-0-60-240` and a generic "offer is unavailable" rejection (`:129`).
- **Effect:** hive count is unconstrained by acreage or crop need, the delivery target is implicit in a separate seam, and a routine phase-boundary race can block acceptance with no recovery hint.
- **Fix:** add `fieldId`, `cropId`, `acres` and `requiredHives = acres × requiredHivesPerAcre(cropId)` to the offer/contract, validate `hiveCount` against it with a documented override, and return a structured `STALE_OFFER` result carrying the fresh `offerId`.

## F-08 — Medium — uncalibrated economics and a standing accounting bug

- **Evidence:** `POLLINATION_BOOKING_FEE_SHARE = 0.25` (`bees.ts:229`) has no derivation; `pollination_fee_cents_per_colony = 5000` is `"estimate"/"low"` (`apiary.json:9,32`). `derivedApiaryBuyerStanding` counts `missedContracts` as `status === 'accepted' && endDay < state.clock.day` without a `yearIndex` check (`bees.ts:147-150`), and the resulting band is stamped on every apiary entry (`:1024-1031`) and shown in `ApiaryObservation.buyerStanding` (`observe.ts:760`).
- **Effect:** a next-year accepted contract is wrongly marked missed after day 240 of the current year, penalizing an agent for a contract whose window has not happened; the fee/share split has no economic justification.
- **Fix:** add `contract.yearIndex === state.clock.yearIndex` to the `missedContracts` filter; move the booking share and fee band into `calibrated-livestock.ts#CALIBRATED_APIARY` with provenance and a sensitivity check. [[lat.md/livestock#Apiary]]

## F-09 — Low — wrapped-window inconsistency and missing full-fee rationale

- **Evidence:** `nextPollinationOffer` rejects `start_day > end_day` (`registry-apiary-contracts.ts:29-34`), while `createApiarySystem` computes `nectarSeasonDays` with wraparound (`bees.ts:599-603`) but tests `inNectarSeason` with a non-wrapping comparison (`:625-627`). Settlement emits `settlementNote` only when `fulfilledColonies === 0` (`bees.ts:1013-1018`).
- **Effect:** a future wrapped calendar would offer no contracts while still running a broken nectar gate; a full-fee contract gives the agent no auditable reason for the payout.
- **Fix:** unify window arithmetic in a shared helper used by both offer generation and `createApiarySystem#inNectarSeason`; emit `deliveryBasis`/`bloomOverlapDays` on every settled contract and echo it through `inspect_contracts`.

## F-10 — Info (verified working, no fix required)

- `manage_bees` registration/routing: `src/farmbench/tools/livestock/apiary.ts:18-25,30-42`, `src/farmbench/tools/registry.ts:176,359`; contract actions reach `manageApiaryContracts` (`registry-apiary-contracts.ts:81-191`). [[lat.md/tool-catalog#Field and animals]]
- Seeded ±10% offer creation with live `maxHives` and reserved-colony exclusion (`registry-apiary-contracts.ts:44-77`).
- Real `ApiaryPollinationContract` state mutation and tracking (`registry-apiary-contracts.ts:171-189`; `bees.ts:123-137`).
- `activePollinationContractColonyIds` reservation with real opportunity cost (`bees.ts:464-480,620-624,744-753`; `registry-apiary-harvest.ts:37-44,160-183,304-311`).
- Settlement fires at Night after `endDay`, mutates contracts, guards integer safety, and posts a balanced `cash`/`livestock_sales` ledger entry (`bees.ts:964-1050,1109`).
- `POLLINATION_BOOKING_FEE_SHARE` fallback applies on non-delivery and is unit-tested (`bees.ts:229,994-998`; `tests/unit/engine/bees.test.ts:647-706`).
- Flowering-gated crop-yield benefit (`agronomy.ts:731-744,1172`; `phenology.ts:211-225,294`).
- Apiary system runs in standard runs (`facade.ts:247`; `systems.ts:119-137,167-168`); 1460-tick clock (`clock.ts#PHASE_WINDOWS`; `calendar.ts#TICKS_PER_CROP_YEAR`); dual-basis scoring. [[lat.md/simulation#Phase clock]]

## Recommended fix order

1. **F-01, F-02** — make rental windows derive from crop flowering and make settlement require bloom overlap. Without these the lens does not exist; every other fix is cosmetic.
2. **F-04, F-06** — expose the window/bloom/settlement view and an actionable delivery briefing so an agent can perceive and execute the (now real) timing decision.
3. **F-05** — add the full-fee test and aligned-vs-misaligned counterfactual so the repaired mechanics are pinned by CI.
4. **F-07, F-08, F-09** — size contracts from `requiredHivesPerAcre`, fix the offer race, correct standing accounting, and calibrate fees/windows.
5. **F-03** — add the pollination driver and score band, recalibrate economics, and enforce a profitability floor; verify on seed 1 that an aligned agent beats a misaligned one once runtime probes are available.
