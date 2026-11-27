# Findings and fixes — postharvest lines

Severity-ranked, source-verified findings. `runtime-probed` evidence is absent by operator constraint. Every finding names an exact file/symbol fix and a positive and negative regression scenario.

## F1 — Critical: Seven-day retention window conflicts with the three-key invariant

**Evidence and class (source-verified).** `engine/postharvest.ts#POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` (98) is used by `#pruneProcessedDays` (182-201) to retain day keys from `now-7` through `now` — up to eight keys. `processHarvestLot` writes the retained map back at 419-426. `engine/state/invariants-extra.ts:132-139` throws `TypeError('postharvest daily totals are invalid')` when `Object.keys(processedKg).length > 3`, and `engine/tick.ts#runTick` (102-104) calls `assertStateInvariants` on every tick.

**Exact fix.** Make `pruneProcessedDays` retain at most 3 day keys and align `POSTHARVEST_PROCESSING_WINDOW_DAYS` to the invariant (or raise the invariant bound to the published 7/8 and update both constants together); one authority must own the window.

**Regression — positive.** Processing on four distinct days within the published window succeeds and the next `runTick` passes with no throw; the capacity ledger still covers the current day.

**Regression — negative.** A hand-built state with four day keys is rejected by `assertStateInvariants` with the specific message, and no cash or lot is changed before the rejection.

## F2 — Critical: Partial-capacity repeat duplicates the graded lot id

**Evidence and class (source-verified).** `engine/postharvest.ts#processHarvestLot` (338-358) caps daily intake, so a lot larger than the remaining capacity is only partially consumed, and line 370 always mints `id: `${lot.id}-GRADED``. A second call on the same remaining raw lot produces a second inventory row with the same id; `engine/state/invariants.ts:1014-1017` rejects duplicate lot ids on the next tick (harness crash after a successful tool result).

**Exact fix.** Derive a unique graded id from the line and day sequence (for example `${lot.id}-GRADED-${lineId}-${clock.day}-${n}`) via a collision check against `state.inventory`, or refuse a repeat with `ALREADY_GRADED` when the raw lot already has a `-GRADED` descendant.

**Regression — positive.** A second partial processing pass creates a second, uniquely identified graded lot and the next `runTick` passes; both lots price by grade A.

**Regression — negative.** Repeating on an already fully graded lot returns `ALREADY_GRADED` (or `UNKNOWN_ID`) with unchanged inventory, ledger and cash, never a duplicate id.

## F3 — High: No shelf-life spoilage for graded lots

**Evidence and class (source-verified).** `engine/value-added-processing.ts#advanceProcessingNight` (603-643) filters only `extendedSystems.valueAdded.batches` and haircuts only their `outputLotId`. Postharvest output is a `${lot.id}-GRADED` row with the raw `productId` (`postharvest.ts:369-377`) and no batch, so no night pass ages it. The published seven-day constant is consumed only by the mass ledger, and grep finds no spoilage alert for graded lots. The prompt's '7-day window-day life' is therefore not simulated as shelf life.

**Exact fix.** Add a dated shelf-life field to graded lots (or a postharvest batch seam) and a `advancePostharvestNight` pass in `engine/labor-system.ts#runNightDomainPasses` that applies a published spoilage share once past the window, plus an alert in `engine/observe-alerts.ts` with a `sell_*` enabling tool.

**Regression — positive.** A graded lot held past its dated life loses a published share of value once, is flagged, and is rejected by the sale outlet with `EXPIRED_PRODUCT`.

**Regression — negative.** A graded lot inside its life and a second night on an already-spoiled lot produce no further value change or alert.

## F4 — High: Finished-good price and sale gate cannot govern graded lots

**Evidence and class (source-verified).** `engine/value-added-processing.ts#finishedGoodPriceCentsPerKg` (145-153) returns `undefined` unless the id starts with `processed_`; `#finishedGoodSaleGate` (260-294) returns `null` for anything else. Graded lots keep `productId: lot.productId` (`postharvest.ts:371`), so `sell_direct` sees `finishedPrice === undefined` (`market-channels.ts:336`) and settles them as ordinary crop lots via `settledLotPriceCents` with grade A and capitalized premium; the lineage/withdrawal gate is skipped.

**Exact fix.** Either mint a `processed_<line>` finished lot for postharvest output and register a grade-dependent price in `PROCESSING_LINES`, or state explicitly that graded lots are ordinary crop lots and add an equivalent postharvest gate at every sale outlet.

**Regression — positive.** A graded lot is priced from a single engine-controlled register and is refused when lineage/withdrawal/spoilage gates fail, identically through `sell_direct` and any other outlet.

**Regression — negative.** A caller-supplied price argument never changes payable cash; an ungraded raw lot still prices from the ordinary crop path.

## F5 — High: Duplicate postharvest build is not refused

**Evidence and class (source-verified).** `engine/postharvest.ts#buildPostharvestLine` builds `POST-${yearIndex}-${lines.length + 1}` (242) and only checks the eight-line cap (235-237); a second build of the same kind posts another capital charge and appends another NAV-bearing structure and line row.

**Exact fix.** Add a per-kind guard in `engine/postharvest.ts#buildPostharvestLine` returning `ALREADY_INSTALLED` before `postLedgerEntry`, keeping `RECORD_CAP_EXCEEDED` as the separate cap path.

**Regression — positive.** A second `build_postharvest_line` of the same kind returns `ALREADY_INSTALLED` with cash, ledger, structures and line list unchanged; a different kind still builds.

**Regression — negative.** First build posts exactly the profile capital once and the eighth line still hits `RECORD_CAP_EXCEEDED`.

## F6 — High: `sell_direct` lien guard checks the product id, not the lot id

**Evidence and class (source-verified).** `tools/registry/market-channels.ts#sell_direct` (338-348) passes `crop` to `engine/lender.ts#lienSaleGuard`, which matches exact `collateral:<id>` strings (`lender.ts:482-486`). A graded lot pledged by lot id can therefore settle through the direct channel without a lien release, while `tools/registry/markets.ts#sellFinishedGoodLot` (130) keys correctly on `lot.id`.

**Exact fix.** Resolve the sale lot before the lien check in `sell_direct` and pass `lot.id` to `lienSaleGuard`, echoing the lot id in the rejection data.

**Regression — positive.** A pledged graded lot is refused with `SALE_REQUIRES_LIEN_RELEASE` until `release_lien` names that lot id, then settles.

**Regression — negative.** An unpledged graded lot still settles through the same channel with unchanged price math.

## F7 — Medium: Observation lacks grade age, spoilage and capacity-blocked hints

**Evidence and class (source-verified).** `tools/registry/crop-animal-expansion.ts#get_postharvest_status` (126-144) exposes installed lines, today's processed kg and profiles, and `engine/observe-views.ts#postharvestView` (3283-3293) exposes only `lineCount` and `processedKgToday`. No alert discloses a lot's grade age, a near-capacity line or the next enabling tool, while `valueAddedAlerts` (`observe-alerts.ts:1349`) covers only value-added batches.

**Exact fix.** Add graded-lot age/shelf-life and remaining-capacity fields to `postharvestView` and a `postharvestAlerts` helper wired in `observe-views.ts#allAlerts` with `noticeEnablingTool` entries naming `process_harvest_lot` and the sale tool.

**Regression — positive.** Observation discloses line capacity remaining and graded-lot age, and a blocked line produces an alert with an actionable enabling tool.

**Regression — negative.** With no postharvest seam, observation contains no postharvest fields or phantom enabling tool.

## F8 — Low: Labour rate differs between postharvest and value-added cost math

**Evidence and class (source-verified).** `engine/postharvest.ts#processHarvestLot` (344-347) prices labour at `labourMinutesPerKg * kg * 1800 / 60` (30¢/min), while `engine/value-added-processing.ts#processValueAddedBatch` (466-468) uses `labourMinutesPerKg * kg * 25 / 60` (25¢/min). Both are engine constants but the divergence is unexplained and affects gross-margin arithmetic across lines.

**Exact fix.** Introduce one published `LABOUR_CENTS_PER_MINUTE` constant in a shared module and derive both handlers' labour charges from it, or document the two bands explicitly in the profile table.

**Regression — positive.** Changing the shared rate changes both postharvest and value-added labour postings together and NAV/cash stay reconciled.

**Regression — negative.** With zero minutes or zero capacity no labour entry is posted and cash is unchanged.

## F9 — Low: Registry order values collide with value-added entries

**Evidence and class (source-verified).** `tools/registry/crop-animal-expansion.ts` uses orders 141-146 and `tools/registry/value-added-processing.ts` also uses 144/145/146. `TOOL_REGISTRY` (401-450) sorts stably and `TOOL_BY_NAME` asserts unique names (453-462), so behavior is deterministic today but the sequence is drift-prone.

**Exact fix.** Assign distinct fractional order values to one of the two groups and rely on the name-uniqueness assertion as the hard gate.

**Regression — positive.** `exportToolSchemas()` returns a stable strictly ordered list with no duplicate order values.

**Regression — negative.** Adding one tool in either group does not reorder unrelated processing or perennial tools.

