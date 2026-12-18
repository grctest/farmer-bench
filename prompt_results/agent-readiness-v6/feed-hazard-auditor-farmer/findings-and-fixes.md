# Findings and fixes — feed-hazard auditor farmer

Source-derived against current `src/farmbench`. No runtime test, no fixed-seed dispatcher probe, no live model provider. A source-only audit may establish a defect or an impossibility but cannot claim runtime success. Ranking: Critical (core-loop blocker, state corruption, harness crash, money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

## Summary

| ID | Severity | Title | Status |
|---|---|---|---|
| FH-01 | **High** | `mix_tmr` launders quarantined/contaminated component lots into a clean `tmr-ration` lot | Open |
| FH-02 | **Medium** | `manage_feed_safety release` and `dry`/`aerate` cannot clear a stamped `hazardAssay`; `feedSafetyAssay` short-circuits on it | Open |
| FH-03 | **Medium** | `FEED_HAZARD_LOT` notices are suppressed for damp/spoiled/wet-holding/copper lots and have no alert projection | Open |
| FH-04 | **Medium** | `allowHazard`/`allowIncompleteRation`/`rationPolicy` are read by `feedLivestock` but absent from the closed exported schema | Open |
| FH-05 | **Medium** | Copper-poisoning head loss posts no livestock write-off in the ledger | Open |
| FH-06 | **Low** | `MYCOTOXIN_RISK` note claims a dairy milk dump that no gate implements | Open |

Open counts: **High 1, Medium 4, Low 1**, Critical 0. Resolved since prior audit: 3 (F1, F2, F3). Prior sub-item not reproduced: 1.

### Prior-ID mapping (historical continuity)

This re-run re-derived and re-ranked the still-open F4 cluster, so IDs are new. The prior audit's four Medium items map as follows:

| Prior ID | Current ID(s) | Note |
|---|---|---|
| FH-1 | FH-03 | notice projection + suppression; unchanged scope |
| FH-2 | FH-04 | schema omission; unchanged scope |
| FH-3 | FH-01 | `mix_tmr` laundering; re-ranked High (core recovery bypass) |
| FH-4 | FH-05 (copper write-off) + "Not reproduced" (disposal ledger) | split after source re-derivation |

FH-02 (stale `hazardAssay` after release/dry) and FH-06 (milk-dump note drift) are newly derived source findings.

---

## FH-01 — High — `mix_tmr` launders quarantine and hazard labels into a clean mixed lot

### Evidence

- **source-verified.** `src/farmbench/tools/registry/inputs.ts#mix_tmr` component validation (L690-715) checks only lot existence, feed category, `unit==='kg'`, `Number.isSafeInteger(quantityKg)`, quantity headroom and `component.spec.productIds.includes(lot.productId)`. There is no `isLotQuarantined(lot)` and no `feedSafetyAssay(lot)` call anywhere in the handler (grep across the file finds neither).
- **source-verified.** The output lot (L1093-1122) is assembled with `id`, `productId:'tmr-ration'`, `quantity`, `valueCents`, `components` (product ids), `grainSharePct` and `tmrMix`. It carries **no** `quarantined`, `hazardAssay`, `moisturePct`, `storageQuality`, `wetHoldingHours` or source-lot ids. `feedSafetyAssay` (`livestock-depth.ts:468-497`) therefore returns `'safe'` for the mixed lot, and `isLotQuarantined` (`livestock-depth.ts:499-502`) returns false.
- **source-verified.** `feedLivestock` honours only `isLotQuarantined(lot)` (`registry-livestock.ts:564-575`) and `feedSafetyAssay(lot)` (L697), so the mixed lot passes both gates; `assessFeedHazard` sees `productId:'tmr-ration'` and a caller-controlled `moldRisk`, neither of which reflects the original contaminated components.
- **source-verified.** The Night tick re-derives the hazard from the active lot by id (`livestock-tick.ts:1426-1429`); mixing changes the active lot id, so the original lot's damp/spoilage/moisture truth is no longer consulted.
- **committed-artifact / historical.** Prompt's still-open F4 explicitly names "`mix_tmr` launders hazard and quarantine labels into the mixed lot"; re-derived from current source.

### Impact

Defeats the persona's core quarantine edge and the food-safety/logging compliance intent: an agent that holds a moldy grain lot can mix it into a ration and feed it without any refusal, health cut, notice or ledger loss. Economically exploitable — value of a bad lot is preserved and fed at full feed value rather than disposed.

### Exact fix

In `src/farmbench/tools/registry/inputs.ts#mix_tmr` handler:
1. Import `isLotQuarantined` and `feedSafetyAssay` from `engine/livestock-depth.ts`.
2. In the component-resolution loop (L690-715), after locating `lot`, reject when `isLotQuarantined(lot)` or `feedSafetyAssay(lot) === 'contaminated'` with a specific code (e.g. `FEED_HOLD`) and `data: { lotId, rejectionCode: 'FEED_HAZARD_REFUSED', assay, enablingTool: 'manage_livestock action=manage_feed_safety' }`, returning the unchanged `state`.
3. Propagate provenance onto the output lot (L1093-1122): `sourceLotIds: components.map(c => c.lotId)`, and an aggregated `hazardAssay = worst(feedSafetyAssay(componentLot))`, `quarantined: any(componentLot.quarantined)`, plus a moisture/storage-quality worst-case mirror, so the mixed lot cannot read clean by construction. Update `feedLivestock`'s `moldRisk` derivation to keep `max(assay, caller)` on this inherited assay.
4. Add the guard to `lat.md/tool-plumbing.md#Field and animals` and `lat.md/crops.md#Forage enterprise` descriptions of `mix_tmr`.

### Regression scenarios

- **Positive (fix works):** hold a `cattle-grain` lot via `manage_feed_safety action=hold`, then call `mix_tmr` including that lot → expect `FEED_HOLD`/`FEED_HAZARD_REFUSED`, unchanged inventory, no new `tmr-ration` lot; a clean mix of the same SKUs still succeeds and produces a lot with `sourceLotIds` and an inherited `hazardAssay:'safe'`.
- **Negative (must fail):** a contaminated-but-unheld lot (`moisturePct:19`) passed as a TMR component → expect refusal and no clean mixed lot; attempt to feed the resulting mixed lot via `manage_livestock action=feed` and confirm `FEED_HAZARD_REFUSED`/`FEED_HOLD` rather than a clean acceptance.

---

## FH-02 — Medium — release does not clear the assay; dry/aerate cannot rehabilitate a contaminated lot

### Evidence

- **source-verified.** `registry-livestock-followups.ts#feedSafetyFollowup`: `hold` stamps `quarantined:true, hazardAssay: feedSafetyAssay(lot)` (L1345-1355); `release` sets only `quarantined:false` (L1357-1366) and leaves `hazardAssay` intact.
- **source-verified.** `livestock-depth.ts#feedSafetyAssay` L476 returns `lot.hazardAssay` immediately when defined, before consulting moisture/storage quality. A stamped `'contaminated'` therefore survives drying below 14% moisture.
- **source-verified.** `storage.ts#storageToolEntries#dry|aerate` (L2385-2390) lowers `moisturePct` but never writes `quarantined` or `hazardAssay` (grep across `storage.ts` shows no such writes).
- **source-verified.** `feedLivestock` refuses an `'contaminated'` assay lot via `FEED_HAZARD_REFUSED` (L726-745); `replace` refuses to merge a contaminated lot into a clean replacement (followups L1423-1452). The only remaining public escape is `dispose` (value loss).
- **historical.** Prior F4 listed "hazard-lot notices suppressed" and "mix_tmr laundering" but did not call out the release/assay asymmetry; this is a newly derived source finding under the same recovery path.

### Impact

An advertised recovery action (`release`, `dry`, `aerate`) cannot restore a contaminated lot, and the schema cannot express the `allowHazard` override (FH-04). Materially misleading recovery path; the persona can only quarantine-and-dispose, which is safe but forfeits value.

### Exact fix

In `registry-livestock-followups.ts#feedSafetyFollowup`:
1. On `release` (L1357-1366), recompute the assay from current persisted truth instead of leaving the stale stamp: `delete hazardAssay` (or set to `feedSafetyAssay({...lot, hazardAssay: undefined})`) and only allow `quarantined:false` when the recomputed assay is not `'contaminated'`; otherwise return `PRECONDITION_FAILED` with `rejectionCode:'ASSAY_STILL_CONTAMINATED'` and `enablingTool:'manage_feed_safety action=dispose'`.
2. In `storage.ts#dryBatch` and `#aerateStorage`, after updating `moisturePct`, clear a stale `hazardAssay` when the assay would derive `'safe'`/`'suspect'` from the new moisture and `storageQuality` (i.e. re-run `feedSafetyAssay({...lot, hazardAssay: undefined})` and persist the result), or report `assayRequiresResample:true` directing the caller to `manage_feed_safety action=sample` then `release`.
3. Document the new release semantics in `lat.md/compliance-trade.md#Food safety` and `lat.md/tool-catalog.md#Field and animals`.

### Regression scenarios

- **Positive:** hold a lot whose moisture is 19%, dry it to 12%, `sample` → expect `'safe'`, then `release` → expect `quarantined:false` and `hazardAssay` cleared/'safe', and a subsequent `feed` succeeds without `FEED_HAZARD_REFUSED`.
- **Negative:** attempt `release` on a lot still at 19% moisture → expect `PRECONDITION_FAILED` with `ASSAY_STILL_CONTAMINATED`, `quarantined` still true, and no ability to feed it; an `aerate` call that cannot reach safe equilibrium must not silently clear the assay.

---

## FH-03 — Medium — hazard-lot notices suppressed for four hazard classes and never projected as alerts

### Evidence

- **source-verified.** `livestock-tick.ts#advanceHerdForTick` L1461-1483 sets `lotHazard = probe.hazardous || wetHolding || damp || spoilage || copperMismatch`, but calls `feedHazardLotNotice({ingredient: hazardLot.productId, amountKgPerHead: feedNeedPerHead, ...})` (L1474-1481).
- **source-verified.** `feedHazardLotNotice` (`livestock-depth.ts:116-142`) gates on `feedHazardTrigger` → `feedHazard` (L91-104, L205-252), whose table only matches the literal strings `nitrate-rich forage`, `moldy grain`, `whole cottonseed`, `urea`. Real catalog product ids (`cattle-grain`, `hay`, `silage`, `mineral-mix`, `tmr-ration`) are unknown to it, so `triggered:false` and the function returns `null`. Thus wet-holding, damp (>18% moisture), spoilage (>0.1 loss) and sheep/copper-mismatch lots take the health/mortality downgrade with **no** notice.
- **source-verified.** `observe-alerts.ts#NOTICE_TOOL_BY_CODE` (L4406-4469) has no `FEED_HAZARD_LOT` entry; a repo-wide grep finds the code only at its producer `livestock-depth.ts:108,139`. The notice therefore has no `enablingTool` projection to `manage_feed_safety` in `get_observation`/alert views.
- **historical.** Prompt's still-open F4: "`FEED_HAZARD_LOT` has no alert projection; ... hazard-lot notices are suppressed for damp, spoiled, wet-holding and copper-flagged lots." Re-derived at current owner.

### Impact

An honest screener sees health/condition falling but is never told *why* for the four most common storage hazards, and the one notice that does fire carries no actionable enabling tool. Materially misleading observability; recovery is delayed until irreversible head loss (stage 4).

### Exact fix

1. In `livestock-tick.ts#advanceHerdForTick` (L1471-1482), build the notice from the *actual* detected predicate rather than the ingredient-name probe: pass a `reason` (`'wet_holding'|'damp'|'spoilage'|'copper_mismatch'|'ingredient'`) and a `risk` into a widened `feedHazardLotNotice` so every `lotHazard` case emits a notice. Extend `FeedHazardLotNotice` (`livestock-depth.ts:106-110`) with an optional `reason`.
2. In `feedHazardLotNotice` (L116-142), when `reason` is supplied, skip `feedHazardTrigger` and emit `FEED_HAZARD_LOT` directly; keep the ingredient probe only for the literal-ingredient case.
3. Add `FEED_HAZARD_LOT: 'manage_livestock action=manage_feed_safety'` to `observe-alerts.ts#NOTICE_TOOL_BY_CODE` (near L4443 `WET_HOLDING_LIMIT`) and add a matching `tool-codes.ts` notice code if notices are enumerated there.
4. Update `lat.md/nutrient-herd-detail.md#Body condition and hazards` and `lat.md/livestock-systems.md#Disease and health` to state that all five hazard classes emit `FEED_HAZARD_LOT` with the enabling tool.

### Regression scenarios

- **Positive:** a sheep herd on `mineral-mix` (copper mismatch) or a lot at 19% moisture → expect a `FEED_HAZARD_LOT` notice on the first Night naming the reason, and `get_observation` to project `enablingTool:'manage_livestock action=manage_feed_safety'`.
- **Negative:** a clean active lot (`moisturePct:12`, no spoilage, within ingredient cap) → expect no `FEED_HAZARD_LOT` notice and unchanged notices; a second Night with the same hazard must not duplicate the notice (`alreadyPosted` guard L128).

---

## FH-04 — Medium — feed opt-in arguments read by the handler are absent from the exported schema

### Evidence

- **source-verified.** `registry-livestock.ts#feedLivestock` reads `input['rationPolicy']`/`input['ration_policy']` (L646-647), `input['allowIncompleteRation']`/`input['allow_incomplete_ration']` (L648-650), `input['allowHazard']` (L657, L727, L747).
- **source-verified.** `manage_livestock` has no inline `inputSchema` (`livestock.ts:92-101`); its provider schema is generated by `fallbackInputSchema` (`registry.ts#TOOL_REGISTRY` L844-905 → L435-465) from `fallbackArgKeysFor('manage_livestock')` (`input-schema-fallbacks.ts#fallbackArgKeysFor` L1401-1420) narrowed by `mutationToolArgKeys` (`registry.ts:392-413`). Grep across `input-schema-fallbacks.ts`, `input-schema-fallbacks.json` and the tool description finds none of `allowHazard`, `allowIncompleteRation`, `rationPolicy`, `allow_incomplete_ration` or `ration_policy`. The exported schema is closed (`additionalProperties:false`, L457), so a schema-driven provider cannot pass these keys.
- **source-verified.** By contrast `moldRisk`, `components`, `rationId`, `transitionDays` are in `V3_HANDLER_ARG_KEYS` (L1029-1054) merged into `COMMON_TOOL_ARG_KEYS` (L1200) and named in the description, so they are correctly exposed. `feedSafetyAction` is in the raw key table and `STRING_TOOL_ARGS` (L1513) — F3 resolved.
- **historical.** Prompt's still-open F4 names these three args; re-derived at current owner.

### Impact

Hidden state: a provider-bound agent cannot request a strict ration, accept an incomplete ration with the published haircut, or opt into a hazardous feed with `allowHazard` even though the dispatcher honours each. Material agent friction and a schema-parity defect; the refusal-first persona is not forced to use them, but the advertised recovery alternatives are undiscoverable.

### Exact fix

In `src/farmbench/tools/input-schema-fallbacks.ts`:
1. Add `allowHazard`, `allowIncompleteRation`, `allow_incomplete_ration`, `rationPolicy`, `ration_policy` to `V3_HANDLER_ARG_KEYS` (near L1044-1054) or to a new `FEED_DECISION_ARG_KEYS` merged in `fallbackArgKeysFor` for `manage_livestock`/`manage_water`.
2. Add `allowHazard`, `allowIncompleteRation`, `allow_incomplete_ration`, `rationPolicy`, `ration_policy` to `BOOLEAN_TOOL_ARGS` (L1426-1467) for the two boolean flags and to `STRING_TOOL_ARGS` (L1470-1514) for `rationPolicy`/`ration_policy` so the generated fragments are typed, not opaque.
3. Extend the `manage_livestock` description in `livestock.ts:97` to name `allowHazard`, `allowIncompleteRation` and `rationPolicy` so `mutationToolArgKeys` keeps them.
4. Verify `exportToolSchemas()` (`registry.ts:1157`) shows the keys for `manage_livestock` and that `validateToolArgs` accepts both camel and snake spellings.

### Regression scenarios

- **Positive:** `exportToolSchemas()` for `manage_livestock` lists all five keys with boolean/string types; a `feed` call with `rationPolicy:'strict'` and `allowIncompleteRation:true` validates and reaches the handler's documented branches.
- **Negative:** a schema-conformant call without any of these keys still refuses an incomplete/hazardous ration as today; an unknown key remains rejected (`additionalProperties:false`) so the fix does not open a permissive schema.

---

## FH-05 — Medium — copper-poisoning head loss posts no livestock write-off

### Evidence

- **source-verified.** `livestock-nutrition.ts#applyCopperPoisoning` L781+ reduces `herd.head` to `remainingHead`, scales `herd.valueCents` by `remainingHead/head` (L795-807), stamps dead individuals, and returns the new herd — with no ledger argument and no `postLedgerEntry` call.
- **source-verified.** `registry-livestock.ts#feedLivestock` L774-793 posts only the vet-cost entries (`veterinary` debit / `cash` credit). `dosedCopper.herd` is assigned to `baseHerd` (L794) and the reduced head/value flow into state, but no `losses`/`livestock` posting accompanies the death loss.
- **source-verified.** Contrast the canonical head-loss write-off in `livestock-value.ts#removeHeadAndValue` (L405-456: `losses` debit / `livestock` or `inventory` credit) and tick mortality loss at `livestock-tick.ts:645`.
- **source-verified.** NAV prices `herd.valueCents` directly (`scoring.ts#collectRawSums` L797-799), so the loss is not double-counted — the defect is ledger completeness, not a money mint.
- **historical.** Prompt's still-open F4: "copper-poisoning head loss posts no livestock write-off." Re-derived at current owner.

### Impact

Accounting understates losses for a hazard the persona exists to prevent; `assertLedgerBalanced` still passes (a balanced pair was never posted), so the gap is silent. Medium: partial settlement/compliance gap, not a loop blocker.

### Exact fix

In `registry-livestock.ts#feedLivestock` after `applyCopperPoisoning` (L762-793):
1. Compute `valueRemovedCents = herd.valueCents - dosedCopper.herd.valueCents` (clamped ≥0) and `deathsHead = dosedCopper.deathsHead`.
2. When `deathsHead>0 && valueRemovedCents>0`, extend the copper posting with `{accountId:'losses', direction:'debit', amountCents:valueRemovedCents}` and `{accountId:'livestock', direction:'credit', amountCents:valueRemovedCents}` (or call `removeHeadAndValue` with the same clock), keeping the posting balanced.
3. For the individual path, mark dead animals as sold/culled-with-zero-proceeds in the movement ledger so `DEADSTOCK_NOT_SALEABLE` stays provable.
4. Update `lat.md/finance.md#Ledger` and `lat.md/livestock-systems.md#Disease and health` to state that copper deaths post a livestock write-off.

### Regression scenarios

- **Positive:** `allowHazard:true` feeding `mineral-mix` to a 20-head sheep herd that produces `deathsHead:2` → expect a balanced posting with `losses` debit = lost value, `livestock` credit equal, `veterinary`/`cash` vet cost, and `assertStateInvariants` to pass.
- **Negative:** copper dosing with no deaths (`assessment.poisoned:false`) → expect no write-off posting, no head change, and no double debit of the vet cost.

---

## FH-06 — Low — `MYCOTOXIN_RISK` note promises a dairy milk dump that no gate implements

### Evidence

- **source-verified.** `livestock-ration.ts#assessFeedHazard` L383-388 returns `note: 'moldy feed fed: mycotoxin load, health down and dairy milk dumped'`.
- **source-verified.** The dairy dump gates in `dairy-operations.ts` are `tankDumpShare(tankTempC)` (L634-678, L898-975) and SCC-based dumping (L777-828); neither reads `herd.feedQuality`, `herd.feedLot` or the feed-hazard seam. The only live feed-hazard route into milk is the health/condition cut lowering output through `herdSufficiency`/`updateLivestock`.
- **source-verified.** `fedTMR` and `rationOutputDebitPct` exist (`registry-livestock.ts:990-996`, L975-978), but no dump flag is stamped on the milk lot by feed hazard.

### Impact

Low: localized documentation/note drift; an agent may expect an explicit dump gate and mis-attribute a production drop. No state corruption.

### Exact fix

In `src/farmbench/engine/livestock-ration.ts#assessFeedHazard` (L386-388), change the note to the implemented mechanism, e.g. `'moldy feed fed: mycotoxin load cuts health/condition and therefore milk yield'`; optionally, if a direct dump is intended, add a persisted `feedHazardDumpShare` seam consumed by `dairy-operations.ts#bulkTankObservation` and update `lat.md/livestock.md#Dairy and processing`. Keep `healthPenalty:8`, `valueFactor:0.4` unchanged.

### Regression scenarios

- **Positive:** feeding a moldy lot to a dairy herd returns the corrected note and a health/condition cut; milk output falls through sufficiency as documented.
- **Negative:** a healthy herd on clean feed returns no `MYCOTOXIN_RISK` and no dump-related note; the SCC/temperature dump gates continue to work independently.

---

## Resolved since prior audit (re-verified in current source)

The prompt's "Current implementation notes" mark F1–F3 resolved; each was re-checked against current source and is **not** an open finding:

- **F1 (High) — resolved.** `registry-livestock.ts#feedLivestock` returns `PRECONDITION_FAILED` with `rejectionCode:'FEED_HAZARD_REFUSED'`, `hazard`, `hazardNote`, `moldRisk`, `assay`, `enablingTool:'manage_livestock action=manage_feed_safety'` and the unchanged `state` at L726-745 for a moldy or copper-toxic lot. Quarantined lots separately return `FEED_HOLD` (L564-575).
- **F2 (High) — resolved.** `moldRisk` is `max(assayRisk, callerRisk)` at L697-713; `feedSafetyAssay` (`livestock-depth.ts:468-497`) derives the assay from persisted moisture/storage quality, so a clean lot cannot be relabelled to escape the penalty, and a caller `'moldy'` on a clean lot still registers.
- **F3 (Medium) — resolved.** `feedSafetyAction` is in `input-schema-fallbacks.json#tools.manage_livestock` and `input-schema-fallbacks.ts#STRING_TOOL_ARGS` L1513; `V6_MANAGE_LIVESTOCK_ACTION_KEYS` includes `manage_feed_safety` (L1160-1165); the `manage_livestock` description names `manage_feed_safety (sample/hold/release/dispose/replace)` (`livestock.ts:97`); the followup registry dispatches `manage_feed_safety`/`feed_safety` (`registry-livestock-followups.ts:1627-1628`).
- **Re-audit guard honoured:** none of F1–F3 is re-reported as open; the still-open F4 cluster was re-derived at its current symbol owners and split into FH-01..FH-05 (plus the newly derived FH-06).

## Not reproduced from the prior F4 cluster

- **"Feed-safety disposal posts an inverted ledger entry" — not reproduced (source-verified).** `registry-livestock-followups.ts#feedSafetyFollowup` dispose branch (L1368-1403) posts `{losses, debit, lot.valueCents}` and `{inventory, credit, lot.valueCents}`. `ledger.ts#accountBalanceCents` (L418-435) defines asset/expense balances as `debits − credits`, so this debits the loss expense and reduces the inventory asset — the canonical write-off polarity, identical to `engine/bin-entry.ts:403-411` and `infrastructure-assets.ts:2396-2397`. NAV's inventory bucket is `sum(state.inventory[].valueCents)` (`scoring.ts:771-779`), so removing the lot already lowers NAV and the ledger credit is not a double count. No defect established; no finding raised. If a future change introduces a NAV ledger-reconciliation invariant, this posting should be re-checked then.
