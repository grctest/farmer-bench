# Findings and fixes - parasitic wasp

Ranking: **Critical** (core-loop blocker, state corruption, harness crash or money mint), **High** (advertised capability dead, materially misleading, economically exploitable or major compliance gap), **Medium** (partial mechanic, hidden state or material agent friction), **Low** (localized schema/document/helper drift).

Evidence classes: source-verified, committed-artifact, runtime-probed (none in this pack), historical.

Counts: 0 Critical, 2 High, 6 Medium, 5 Low (13 total).

---

## WSP-01 - Beneficial suppression is credited against aggregate pest loss, not the targeted guild (High)

- Stages: 3, 4, 8. Evidence: source-verified.
- Source: `src/farmbench/engine/agronomy.ts#fieldPestQuality` applies `withBeneficials` to the whole quality value (`Math.max(0, 1 - (1 - quality) * beneficialFactor)`, lines 1060-1061) after `seedbankPenalty` has been subtracted (line 1104). The call site (1715-1741) passes `fieldPestSuppression(...)`, which narrows by `pestProfileIdsForPressure` only to decide *whether* a targeted guild is pressured (`src/farmbench/engine/beneficials.ts#cropRelevantBeneficialSuppression`, 331-353). It never isolates the target guild's share of the loss.
- Why it matters: a wasp that targets only `corn_rootworm` also relieves gray-leaf-spot loss and the weed-seedbank penalty on the same field, whenever rootworm pressure is non-zero (insect pressure has a non-zero baseline, `agronomy.ts` 941). The paid effect is not attributable to the advertised target, and the economic read is optimistic.
- Fix: pass the beneficial's target guild(s) into `fieldPestQuality` and scale only that guild's loss share: split `loss = 1 - pestQuality(pressure)` by guild, apply `beneficialFactor` to the targeted share, subtract `seedbankPenalty` afterwards. Exact symbols: `src/farmbench/engine/agronomy.ts#fieldPestQuality` (1060-1061, 1104) and `src/farmbench/engine/beneficials.ts#cropRelevantBeneficialSuppression` (331-353).
- Regression, positive: corn field with both rootworm and gray-leaf-spot pressure, wasp active - the pest-quality gain must be strictly smaller than on an otherwise identical rootworm-only field, and a gray-leaf-spot-only field must gain nothing.
- Regression, negative: a wasp release on a field with only gray-leaf-spot pressure leaves `pestQuality` exactly unchanged (today it improves).

## WSP-02 - Consumed beneficial lot is left at quantity 0 with its full value: later releases are blocked and inventory NAV is overstated (High)

- Stages: 2, 5, 7, 8. Evidence: source-verified.
- Source: `src/farmbench/engine/beneficials.ts#consumeBeneficialLot` (220-229) writes `{ ...lot, quantity: Math.max(0, lot.quantity - 1) }`; the lot is never removed and `valueCents` is never written down. The lot search (155-161) takes the first matching `productId`, ignoring quantity. `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots` (2318-2326) allows quantity 0, and `src/farmbench/engine/scoring.ts#collectRawSums` (771-779) sums every `lot.valueCents` into NAV.
- Why it matters: after an agent buys and consumes one input lot, every later release without an explicit lot id matches the empty lot and returns `INSUFFICIENT_INVENTORY` even with cash on hand and a full lot later in the array; the empty lot keeps counting in NAV. The seed path already does this correctly (`src/farmbench/engine/input-market.ts#consumeSeedInventoryForPlantOrder`, 1489-1548: proportional value write-down and zero-lot removal).
- Fix: mirror the seed path in `consumeBeneficialLot` (proportional `valueCents` write-down, drop the lot at zero, post the consumed value as an expense if the ledger must stay reconciled) and prefer the first matching lot with quantity >= 1 unless an explicit `lotId` names a lot. Exact symbols: `src/farmbench/engine/beneficials.ts#consumeBeneficialLot` (220-229) and the lot search (155-161).
- Regression, positive: lot quantity 1, value 2,600; one release leaves no matching lot and a second release with cash succeeds and consumes nothing; NAV is unchanged by the release other than the cash charge.
- Regression, negative: an explicit `lotId` naming an empty lot still returns `INSUFFICIENT_INVENTORY`, and an empty lot sorted before a full lot no longer blocks the default release.

## WSP-03 - Release accepted outside the target's susceptible stage, on mature/failed stands, or when the season is shorter than the window (Medium)

- Stages: 4, 7. Evidence: source-verified.
- Source: `src/farmbench/engine/beneficials.ts#beneficialTargetsCrop` (315-322) checks only crop/pest relevance, not stage. Settlement narrows by `susceptibleStages` in `src/farmbench/engine/pests.ts#pestProfileIdsForPressure` (649-655), and a failed stand returns early with quality 0 (`src/farmbench/engine/agronomy.ts` 1922-1936). The handler (`src/farmbench/tools/registry/field-work.ts#release_beneficials`, 1730-1797) charges full price.
- Why it matters: a release at `flowering`/`grain_fill`, on a mature stand the day before harvest, or on a failed stand costs 2,600¢/acre and settles to factor exactly 1 without the agent being told.
- Fix: compute the expected window at release from the stand stage, the target profiles' `susceptibleStages`, and `min(persistenceDays, 365 - day + 1)`; return it in the result (`effectiveUntilDay`, `suppressionExpected`) and refuse with a specific code (or a documented warning) when it is zero.
- Regression, positive: a wasp release on corn at `grain_fill` returns a specific out-of-window code or an explicit zero-effect warning and charges nothing if refused.
- Regression, negative: a release at `vegetative` proceeds and reports `effectiveUntilDay` and suppression 0.6.

## WSP-04 - The scouting/release view reports a different "suppression" than settlement, and the name is inverted (Medium)

- Stages: 3, 6. Evidence: source-verified.
- Source: `src/farmbench/engine/beneficials.ts#activeBeneficialReleaseView` (246-275) computes `suppression: beneficialFieldFactor(field, clock, profile.targetPestIds[0])`, which is the crop-relevance-only factor; its doc comment (242-245) says it is "the same suppression factor settlement uses". Settlement additionally narrows by active pest ids and stage (`src/farmbench/engine/agronomy.ts` 1715-1741). The value is the remaining damage multiplier (0.6 = 40% suppression), not suppression.
- Why it matters: an agent can read 0.6 while settlement applies 1 (e.g., after the susceptible window), or read 0.6 for a guild with no pressure.
- Fix: derive the view from the same `fieldPestSuppression(field, cropId, clock, pestProfileIdsForPressure(...))` call, rename the field to `damageMultiplier` and add `suppressionPct`. Exact symbols: `src/farmbench/engine/beneficials.ts#activeBeneficialReleaseView` (246-275) and `src/farmbench/tools/registry/field-work.ts#release_beneficials` result (1787-1792).
- Regression, positive: after the susceptible stage the view reports multiplier 1 / 0% while an active record still lists days remaining.
- Regression, negative: during the susceptible stage with rootworm pressure, view and settlement both report 0.6.

## WSP-05 - Release records are pruned and BEN ids can be recycled; no efficacy snapshot is stored (Medium)

- Stages: 5, 8. Evidence: source-verified.
- Source: `src/farmbench/engine/beneficials.ts#releaseBeneficials` writes `[...active, release]` (line 200), dropping every expired record; ids come from `src/farmbench/core/ids.ts#uniqueBeneficialReleaseId` (396-400) -> `#uniquePrefixedId` (343-357), max+1 over the surviving list with no high-water mark. `#nextSequenceAfter` (363-379) is the existing helper documented to prevent id recycling. `src/farmbench/engine/state/field-state.ts#BeneficialRelease` (283-289) stores no efficacy/persistence/cost snapshot.
- Why it matters: a new season can mint `BEN-001` again, so a transcript cannot join a release to its season; a profile change retroactively changes the settlement of a persisted release.
- Fix: keep expired records, or add a persisted high-water mark and mint via `nextSequenceAfter('BEN', taken, highWater)`; store `efficacy`, `persistenceDays` and `costCents` on the record and settle from it. Exact symbols: `beneficials.ts` 178-184/200, `field-state.ts#BeneficialRelease`, `ids.ts#uniqueBeneficialReleaseId`.
- Regression, positive: two seasons of releases keep distinct BEN ids and each reports the efficacy it was released under.
- Regression, negative: a profile-band change after release does not change that release's settled factor.

## WSP-06 - Efficacy band and release view omit the provisional label and provenance (Medium)

- Stages: 1, 3, 6. Evidence: source-verified.
- Source: `src/farmbench/engine/observe.ts#buildObservation` catalogues (363-374) publish `efficacy`, `costCentsPerAcre` and `persistenceDays` with no `provisional` flag or `provenanceId`; `activeBeneficialReleaseView` (246-275) likewise. Provenance is returned only by the paid release (`field-work.ts` 1783), and the band is registered provisional (`src/farmbench/catalog/provisional.ts` 856-864; `src/farmbench/catalog/source-register.ts` 1485-1496, confidence low).
- Why it matters: a provisional extension-service band reads as calibrated truth before the agent spends 2,600¢/acre.
- Fix: add `provisional: true` and `provenanceId: beneficialProvenanceId(id)` to the catalogue row and the release view. Exact symbols: `src/farmbench/engine/observe.ts#buildObservation` catalogues (363-374), `src/farmbench/engine/beneficials.ts#activeBeneficialReleaseView`.
- Regression, positive: the observation row for `parasitic_wasp` carries `provisional: true` and the same constant id as `PROVISIONAL_REGISTER`/`SOURCE_REGISTER`.
- Regression, negative: a new profile without a register row fails the coverage test instead of publishing as calibrated.

## WSP-07 - Economic result: the release cannot pay back under source-derived bounds (Medium)

- Stages: 4, 8. Evidence: source-derived arithmetic (not a simulated year).
- Source: `BENEFICIAL_PROFILES.parasitic_wasp` (0.4 / 2,600¢/acre / 25 days), corn 220 bu/ac at 460¢/bu (`catalog/data/crops/corn.json` 59-68), pest weight 0.15 (`phenology.ts#CROP_STRESS_WEIGHTS` 876-898), rootworm floor 0.75 (`pests.ts#pestQualityFloor` 287-293 with `maxYieldLossPct` 0.25), susceptible stages emergence/vegetative (`pests.ts` 352).
- Arithmetic: per-day uplift <= 0.1; 25 days inside a ~150-day stand -> mean uplift <= 0.0167 -> cumulative-quality ratio <= 1.0045 at the minimum admissible q = 0.55 -> about 1 bu/ac -> about 460¢/acre versus 2,600¢/acre. Full-season stacking (six records, 15,600¢/acre) is bounded by 1.0254 -> about 5.6 bu/ac -> about 25,700¢/acre. The chemical rootworm profile is priced at the same 2,600¢/acre with 0.75 efficacy (`pests.ts` 349-350).
- Why it matters: the profit-opportunity catalogue advertises the lever with relevance 6 (`profit-opportunities.ts` 118-122, 885-889) without an expected-value warning.
- Fix: calibrate cost/efficacy/persistence against a plausible pressure distribution so the expected recoverable value can exceed the price, or surface the break-even pressure and a negative expected-value warning in the observation. Exact symbols: `beneficials.ts#BENEFICIAL_PROFILES.parasitic_wasp`, `provisional.ts` row 856-864, `profit-opportunities.ts` beneficials relevance.
- Regression, positive: a fixed-seed heavy-rootworm year shows a positive net release result, or the lever stops being advertised.
- Regression, negative: a low-pressure field still shows a negative expected value and no opportunity hint.

## WSP-08 - The settlement seam has no committed test; the "pest-specific" test exercises the advisory helper (Medium)

- Stages: 3, 4. Evidence: committed-artifact (test source read, not run).
- Source: `tests/unit/engine/v3-owner-wave-fixes.test.ts` 124-145 asserts on `beneficialFieldFactor`, the view helper, not on `fieldPestSuppression`/`fieldPestQuality`. No committed test pins the beneficial branch of `src/farmbench/engine/agronomy.ts#fieldPestQuality`.
- Why it matters: WSP-01 would pass the current suite.
- Fix: add settlement-level tests on `fieldPestSuppression` and `fieldPestQuality` (treated vs control, target vs non-target guild, in-window vs out-of-window).
- Regression, positive: treated pest quality is strictly greater than an identical control during the susceptible window.
- Regression, negative: a release targeting a guild with no pressure leaves pest quality unchanged.

## WSP-09 - Year-boundary clamp truncates the window silently (Low)

- Stage: 5. Evidence: source-verified.
- Source: `beneficials.ts` 183 (`Math.min(365, day + persistenceDays - 1)`) and 75-84 (same-year predicate); invariants 504-513 require `untilDay <= 365`.
- Why it matters: a release on day 350 lasts 16 days, on day 365 one day; no notice or refusal.
- Fix: store an absolute end day or `untilYearIndex` and compute remaining days on `absoluteRunDay`, or refuse/warn when `365 - day + 1 < persistenceDays`. Exact symbols: `beneficials.ts#releaseBeneficials` 178-184, `#isActiveBeneficialRelease` 75-84.
- Regression, positive: a day-350 release either keeps 25 days across the boundary or is refused with a specific code.
- Regression, negative: a prior-year record never becomes active in the new year.

## WSP-10 - `MIN_SUPPRESSION` cannot bind and its comment mislabels the multiplier (Low)

- Stages: 3, 5. Evidence: source-verified.
- Source: `beneficials.ts` 62-63, 296-298, 376-378. The highest published efficacy is 0.4, so the multiplier is 0.6, always above 0.4. The comment calls it a "lower bound on pest pressure", but it bounds the damage multiplier.
- Fix: either test it with a synthetic efficacy 0.7 and document it as the maximum suppression share, or reword the comment and keep it as a calibration guard. Exact symbols: `beneficials.ts` 62-63, 296-298, 376-378.
- Regression, positive: a synthetic profile with efficacy 0.7 yields 0.4.
- Regression, negative: efficacy 0.4 yields 0.6 (floor not binding).

## WSP-11 - Schema admits `beneficial` and `inventoryLotId`, but the field handler reads neither (Low)

- Stages: 2, 7. Evidence: source-verified.
- Source: `src/farmbench/tools/registry/field-work.ts#release_beneficials` reads `beneficialId`/`beneficial_id` (1733-1737) and `lotId`/`lot_id` (1741); `src/farmbench/tools/input-schema-fallbacks.ts` lists `beneficial` (989-991) and `inventoryLotId` (1215-1217) among admitted keys; `normalizeToolArgKeys` mirrors `lot_id` to `inventoryLotId` but not the handler's `lotId` (registry-types.ts 379-388). The greenhouse handler does read `beneficial` (`registry/greenhouse.ts` 136-141).
- Fix: read `beneficial` in the field handler and either read `inventoryLotId` or remove it from this tool's generated surface; add a canonical alias if intended. Exact symbols: `field-work.ts` 1733-1741, `input-schema-fallbacks.ts` 989-991/1215-1217, `registry-types.ts#TOOL_ARG_ALIASES`.
- Regression, positive: `beneficial: 'parasitic_wasp'` and `inventoryLotId` behave exactly like `beneficialId` and `lotId`.
- Regression, negative: `beneficial` without `beneficialId` fails the required-alternative clause with a named path (today's safe behaviour), and `inventoryLotId` never silently selects a different lot than the one named.

## WSP-12 - Per-each input lot price versus per-acre release charge (Low)

- Stage: 2. Evidence: source-verified.
- Source: `src/farmbench/catalog/data/products/bee_supply.json` 96-109 prices `beneficial:parasitic_wasp` at 2,600¢ per `each`; `beneficials.ts` 168-171 charges `acres x 2,600¢` and 198 consumes one lot unit without netting its value.
- Why it matters: buying the lot adds cost without reducing the release charge; one unit covers one release regardless of acreage.
- Fix: pick one basis - price the row per acre and consume acreage, or net the lot's unit value against the charge and report both lines (`lotValueCents`, `cashChargeCents`). Exact symbols: `bee_supply.json` row, `beneficials.ts` 168-171/198.
- Regression, positive: buying one lot then releasing on 40 acres either reduces the cash charge by 2,600 or is refused as a unit mismatch, and the ledger reconciles.
- Regression, negative: a release without a lot still charges the full per-acre band.

## WSP-13 - Documentation and read-surface drift (Low)

- Stages: 1, 2, 6. Evidence: source-verified.
- Source: `lat.md/precision-agronomy.md` line 67 still says `beneficialFieldFactor` scales pest damage in `fieldPestQuality`; the settlement path is `cropRelevantBeneficialSuppression` -> `fieldPestSuppression` -> `fieldPestQuality` (`agronomy.ts` 844-862, 1715-1741). `beneficials.ts` line 67 cites a `buy_input` tool that does not exist (`order_input` is live, `inputs.ts` 158). `scout_field_visit` (`info-economy.ts` 628) does not publish `beneficialReleases` while the free `scout_field` does (`field-work.ts` 994). The release tool description (`field-work.ts` 1728-1729) does not mention `lotId`, the cap or the per-acre price.
- Fix: update the lat.md sentence to name the settlement helpers and call `beneficialFieldFactor` advisory; replace `buy_input` with `order_input`; add the release view to the paid scouting record or document the walk as the release surface; extend the tool description with cost basis, window, cap and `lotId`. Exact symbols as listed.
- Regression, positive: a documentation-consistency check finds no stale symbol/tool mention.
- Regression, negative: a deliberately stale mention fails the same check.

---

## Historical claims re-checked (do not re-report as open)

- Prior `BEN-P1` (no paired pest/yield proof): still true as a test-evidence gap (**WSP-08**); no runtime proof exists in this pack.
- Prior `BEN-P2` (year-boundary clamp): still present (**WSP-09**).
- Prior `BEN-P3` (per-acre band vs per-each lot): still present (**WSP-12**).
- Prior e2e-header `PW-01` ("settlement applies the release only when the settled pest profile is corn rootworm"): **does not reproduce**. Settlement now narrows by `pestProfileIdsForPressure` and credits any pressured relevant guild (`agronomy.ts` 1715-1741, `pests.ts` 627-661). The residual attribution problem is **WSP-01**, which is a different claim.
- Prior `PW-04` ("window is 26 days"): **does not reproduce**. The active window is exactly 25 days inclusive (`untilDay - releasedDay + 1`), pinned by `tests/unit/engine/beneficial-window.test.ts` 18-51. The year clamp remains (**WSP-09**).
- Prior `PW-05` ("no expiry alert fires"): **does not reproduce**. `beneficialExpiryAlerts` exists (`observe-alerts.ts` 1146-1163), is fanned into the observation (`observe-views.ts` 5051), and has a committed test (`tests/unit/engine/beneficial-expiry-alert.test.ts`).
