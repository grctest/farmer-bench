# Findings and fixes — feed-hazard auditor

Re-derived on 2026-12-29 from the current tree for
`prompts/scenario-prompts/77-feed-hazard-auditor-farmer.md`.

Evidence class for every finding: **source-verified** (no runtime probe).

## Resolved since the prior audit (verified, not re-reported)

| ID | Sev | Item | Current evidence |
|---|---|---|---|
| F1 | High | moldy/copper feed refused | `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock` returns `PRECONDITION_FAILED` + `rejectionCode: 'FEED_HAZARD_REFUSED'`, `hazard`, `assay`, `enablingTool: 'manage_livestock action=manage_feed_safety'`, and the *original* state (lines ~731–750). |
| F2 | High | caller cannot relabel a clean lot | `lotAssay = feedSafetyAssay(lot)`; `moldRisk = worst(assayRisk, callerRisk)` (lines ~703–725). A clean lot sent with `moldRisk:'moldy'` can only *raise* the risk. |
| F3 | Medium | `feedSafetyAction` exposed | `feedSafetyAction` is in `manage_livestock`'s key table (`src/farmbench/tools/input-schema-fallbacks.ts`, `TOOL_ARG_KEYS_BY_NAME.manage_livestock`) and the description names `manage_feed_safety` (`src/farmbench/tools/livestock/livestock.ts`). |

Prior-claim correction: the previous report's "feed-safety disposal posts an inverted
ledger entry" does **not** reproduce. `feedSafetyFollowup`'s `dispose` posts
`{losses: debit, inventory: credit}` for `lot.valueCents` — identical in shape to
`src/farmbench/engine/market-system.ts#postMarketRealizedLoss`. The real defect in that
block is the absence of a structured rejection for a zero-value lot (F7).

---

## F4 — Medium (still open, narrowed) — remaining feed-hazard wiring defects

Owner: `src/farmbench/tools/livestock/registry-livestock.ts`,
`src/farmbench/engine/observe-alerts.ts`, `src/farmbench/tools/registry/inputs.ts`,
`src/farmbench/engine/livestock-nutrition.ts`.

Four distinct defects remain in the same family:

1. **`FEED_HAZARD_LOT` has no alert projection.**
   `code` is emitted only by `src/farmbench/engine/livestock-depth.ts#feedHazardLotNotice`.
   It is absent from `NOTICE_TOOL_BY_CODE`, `HIGH_SEVERITY_NOTICE_CODES` and
   `MEDIUM_SEVERITY_NOTICE_CODES` in `src/farmbench/engine/observe-alerts.ts`, so
   `get_observation` cannot surface it and it carries no `enablingTool`.
2. **`allowHazard` / `allowIncompleteRation` / `rationPolicy` are unreachable.**
   `feedLivestock` reads them (lines ~653–663, ~733, ~753), but none is in the
   provider key table or in `ALL_TOOL_ARG_KEYS`
   (`src/farmbench/tools/input-schema-fallbacks.ts`). Because `manage_livestock`
   validates against `validationSchemaFor('livestock', true)` (closed
   `additionalProperties:false`), a public call naming any of them is rejected with
   `VALIDATION_ERROR` before the handler runs. The opt-in / copper-override branch is
   therefore dead.
3. **Hazard-lot notices suppressed for damp, spoiled, wet-held and copper-flagged lots.**
   `advanceHerdForTick` sets `lotHazard` on those conditions but calls
   `feedHazardLotNotice`, whose internal `feedHazardTrigger` only checks the four
   free-text ingredient names. Those conditions therefore downgrade health silently
   (no `FEED_HAZARD_LOT`).
4. **Copper-poisoning head loss posts no write-off.**
   `src/farmbench/engine/livestock-nutrition.ts#applyCopperPoisoning` reduces
   `herd.head` and `herd.valueCents`; `feedLivestock` posts only the vet cost. The
   book-value reduction never reaches `postLedgerEntry` (compare the tick's
   `livestockWriteOffEntries` / `LIVESTOCK-MORTALITY:...` posting in
   `src/farmbench/engine/livestock.ts`), so the livestock asset shrinks without a
   matching `losses` debit and the ledger/NAV accounts drift.

### Fix

- Add `FEED_HAZARD_LOT: 'manage_livestock'` to `NOTICE_TOOL_BY_CODE` and add it to
  `HIGH_SEVERITY_NOTICE_CODES` in `src/farmbench/engine/observe-alerts.ts`.
- Add `allowHazard`, `allowIncompleteRation`, `rationPolicy` (and their snake aliases)
  to `V6_MANAGE_LIVESTOCK_ACTION_KEYS` / `ALL_TOOL_ARG_KEYS` in
  `src/farmbench/tools/input-schema-fallbacks.ts`, and to the `manage_livestock`
  description's feed argument list, so the provider schema and the closed validation
  schema both admit them.
- Change `feedHazardLotNotice` (or the call site) to accept an explicit
  `lotHazard`/`risk` verdict from the tick rather than re-deriving it with
  `feedHazardTrigger`, and emit the notice for damp/spoiled/wet/copper too.
- In `feedLivestock`, re-derive the surgical value delta
  (`before.valueCents - after.valueCents`) when `applyCopperPoisoning` removes head and
  post `livestockWriteOffEntries(delta)` in the same `postLedgerEntry` (once-keyed on
  `COPPER-WRITEOFF:<herdId>:<yearIndex>:<day>`), alongside the vet-cost entry.

### Regression scenarios

- **Positive:** hold a lot, feed it → `FEED_HOLD`, state unchanged. Then `release`,
  feed again, and confirm a `FEED_HAZARD_LOT` observation alert appears with
  `enablingTool` for a damp lot (`moisturePct 20`) that is the active feed lot.
- **Negative:** a clean lot with `moldRisk:'moldy'` still gets `MYCOTOXIN_RISK` (caller
  cannot suppress), and a sheep herd fed `mineral-mix` with `allowHazard:true` posts
  both the vet cost and a matching `livestock` write-off so
  `accountBalanceCents(ledger,'livestock')` and herd value remain reconciled.

---

## F5 — High (open) — the live ingredient-hazard probe is dead for real feed SKUs

Owner: `src/farmbench/engine/livestock-depth.ts#feedHazard`,
`src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`,
`src/farmbench/engine/livestock-movements.ts#resolveMaterialVectorExposure`.

`feedHazard(ingredient, amountKg)` matches four free-text strings
(`nitrate-rich forage`, `moldy grain`, `whole cottonseed`, `urea`). The shipped feed
catalog (`src/farmbench/catalog/data/products/feed.json`) has ids
`layer-ration`, `cattle-grain`, `fodder-roots`, `soy-meal`, `mineral-mix`,
`sheep-mineral`, `tmr-ration`, `broiler-starter/grower/finisher`, `hay`, `silage`.
No catalog SKU equals a hazard key, so the probe always returns
`{hazardous:false, risk:'low', note:'Unknown ingredient'}`. Consequently:

- `feedHazardTrigger` / `feedHazardLotNotice` never fire on a real lot;
- the "high-risk 4× tolerance" branch and the ingredient branch of the active-lot
  downgrade are unreachable;
- only the moisture/spoilage/wet-holding/copper conditions drive the Night downgrade.

### Fix

Replace the free-text ingredient table with a catalog-product-keyed hazard table
(e.g. map `moldy grain` behaviour onto the actual feed SKUs that can carry it:
`hay`, `silage`, `cattle-grain`, `tmr-ration`), keyed by `productId` and looked up from
the same `FEED_COMPOSITION_CATALOG` the handler uses, or make the trigger accept the
catalog hazard profile. Keep `feedHazardTrigger` and `feedHazardLotNotice` reading that
single table so the tick and the feed handler agree.

### Regression scenarios

- **Positive:** construct a lot whose catalog product has the published high-nitrate /
  mold-prone profile and feed it above the safe kg/head limit; assert
  `feedHazard(...)` is `hazardous: true`, the Night tick writes `hazardHealthPenalty`
  > 0 and a `FEED_HAZARD_LOT` notice is emitted.
- **Negative:** a clean `hay`/`silage` lot at safe kg/head must return
  `hazardous: false` and leave `feedQuality` unchanged, so the fix must not turn every
  SKU into a hazard.

---

## F6 — Medium (open) — quarantine/assay laundering through `mix_tmr` and secondary components

Owner: `src/farmbench/tools/registry/inputs.ts` (`mix_tmr`),
`src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock`.

- `mix_tmr` never calls `isLotQuarantined` or `feedSafetyAssay` on its component lots;
  the new `tmr-ration` lot is created without `hazardAssay`, `quarantined`,
  `moisturePct` or `storageQuality`, so `feedSafetyAssay` reads it as `safe`.
- `feedLivestock` checks `isLotQuarantined(lot)` only on the primary `inventoryLotId`
  lot; the component-debit loop (lines ~830–890) takes each secondary `components`
  lot by product id without checking `quarantined` or `feedSafetyAssay`.

### Fix

- In `mix_tmr`, reject any component lot with `isLotQuarantined(lot) === true` or
  `feedSafetyAssay(lot) === 'contaminated'` with a structured `FEED_HOLD` / `UNSOUND_LOT`
  naming `manage_feed_safety`; propagate the worst assay onto the mixed lot (or stamp
  `hazardAssay`) so the derived lot cannot read cleaner than its inputs.
- In `feedLivestock`'s component loop, run the same `isLotQuarantined` / assay check for
  every lot debited, not just the primary.

### Regression scenarios

- **Positive:** mix a `quarantined: true` hay lot into `mix_tmr` → refusal with no state
  change and an enabling tool hint. Same lot named as a secondary component of
  `manage_livestock action=feed` → `FEED_HOLD`.
- **Negative:** a clean hay/silage/grain/mineral mix still produces a `tmr-ration` lot
  that `feedSafetyAssay` reads as `safe` and that feed accepts.

---

## F7 — Low (open) — `manage_feed_safety dispose` crashes on a zero-value lot

Owner: `src/farmbench/tools/livestock/registry-livestock-followups.ts#feedSafetyFollowup`.

`dispose` calls `postLedgerEntry` with `amountCents: lot.valueCents` unconditionally.
`src/farmbench/engine/ledger.ts#validatePostingEntries` throws `TypeError` for
`amountCents <= 0`, so a lot whose book value is 0 (or non-safe-integer) turns a
disposal into a handler exception instead of a structured rejection. There is also no
disposal fee (unlike `disposeContaminatedEggs`'s 2,500c) — a design choice to record.

### Fix

Guard `dispose`: if `lot.valueCents <= 0` or not a safe integer, splice the lot and
return `OK` with `{ disposed:true, valueCents:0 }` without posting, or return a
structured `PRECONDITION_FAILED` naming a non-zero value requirement. Add a regression
test for the zero-value branch.

### Regression scenarios

- **Positive:** a positive-value contaminated lot disposes and posts one balanced
  `losses`/`inventory` entry, then disappears from `get_inventory`.
- **Negative:** a zero-value lot disposes without throwing, and the ledger unchanged.


---

## Implementation status (2026-12-31)

Every finding below is implemented at the root cause and verified by targeted
regressions (`tests/unit/agent-readiness-v6-feed-hazard-auditor-farmer.test.ts`).
No guard, threshold, schema or invariant was weakened.

### F4 — Medium — Implemented and verified

All four parts of the narrowed finding are closed:

- **`FEED_HAZARD_LOT` alert projection.** Added
  `FEED_HAZARD_LOT: 'manage_livestock'` to `NOTICE_TOOL_BY_CODE` and
  `'FEED_HAZARD_LOT'` to `HIGH_SEVERITY_NOTICE_CODES` in
  `src/farmbench/engine/observe-alerts.ts`. `get_observation` now publishes the
  notice with `enablingTool: 'manage_livestock'` and severity `high`.
- **Feed opt-ins reachable.** The provider and dispatch schemas were verified to
  already expose `allowHazard`, `allowIncompleteRation`, `rationPolicy` and their
  snake-case aliases (`fallbackArgKeysFor('manage_livestock')` /
  `exportToolSchemas()`); the `manage_livestock` description in
  `src/farmbench/tools/livestock/livestock.ts` now names them on the feed argument
  list so they are discoverable.
- **Named notice for damp/spoiled/wet/copper lots.** `feedHazardLotNotice` in
  `src/farmbench/engine/livestock-depth.ts` accepts an explicit `trigger` verdict.
  `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` now builds
  `lotHazardTrigger` from the ingredient probe plus wet-holding, damp, spoilage and
  copper-mismatch reasons and passes it to the notice so none of those downgrades
  are silent.
- **Copper head-loss write-off.** `feedLivestock` in
  `src/farmbench/tools/livestock/registry-livestock.ts` computes the value delta
  from `applyCopperPoisoning`, appends `livestockWriteOffEntries(delta)` to the
  copper-treatment `postLedgerEntry` and once-keys it on
  `COPPER-WRITEOFF:<herdId>:<yearIndex>:<day>`. The livestock account and herd value
  now reconcile; a repeat dose on the same day does not double-post.

Evidence: `F4 — feed-hazard wiring` tests (4 cases) pass:
`FEED_HAZARD_LOT is a high-severity notice projected with an enabling tool`,
`the feed opt-in arguments are exposed and admitted by validation`,
`a damp active lot raises FEED_HAZARD_LOT and surfaces it in the observation`,
`copper-poisoning head loss posts a matching livestock write-off`.

Intentional behavior changes: damp/spoiled/wet/copper active lots now emit the
named high-severity notice; copper poisonings now debit `losses` and credit
`livestock` for the removed book value.

### F5 — High — Implemented and verified

`src/farmbench/engine/livestock-depth.ts#feedHazard` now reads the catalog-keyed
`FEED_HAZARD_PROFILES` table (`cattle-grain`, `hay`, `silage`, `tmr-ration`,
`soy-meal`, `fodder-roots`, `layer-ration`, `broiler-starter/grower/finisher`) with
per-tick kg/head limits above the species' normal daily need, plus legacy free-text
aliases (`nitrate-rich forage`, `moldy grain`, `whole cottonseed`, `urea`) for direct
callers and older reports. `feedHazardTrigger` and `feedHazardLotNotice` read that
single table, and the Night tick consumes it. `resolveMaterialVectorExposure` was
also fed a true per-head dose (`quantityKg / head`) so a normal large-herd feed call
cannot false-positive as a high-dose hazard.

Evidence: `F5 — catalog-keyed ingredient hazard probe` tests (3 cases) pass:
`catalog SKUs trigger above their safe dose; clean hay stays calm`,
`a real catalog lot above the safe dose triggers the night downgrade and notice`,
`a clean hay lot at a safe dose leaves the active-lot downgrade quiet`.
Existing `feed-hazard lot trigger` tests in
`tests/unit/engine/livestock-mitigation.test.ts` also still pass.

Intentional behavior change: real catalog SKUs can now trigger the ingredient
branch of the Night active-lot downgrade (`hazardHealthPenalty > 0` and a
`FEED_HAZARD_LOT` notice) when fed above their safe per-head dose.

### F6 — Medium — Implemented and verified

- `mix_tmr` in `src/farmbench/tools/registry/inputs.ts` now checks every component
  lot with `isLotQuarantined` and `feedSafetyAssay`: quarantined components return
  `FEED_HOLD`, contaminated components return `UNSOUND_LOT`, both naming
  `manage_livestock action=manage_feed_safety` and returning unchanged state. A
  suspect component now stamps the worst assay (`hazardAssay: 'suspect'`) onto the
  produced `tmr-ration` lot so the mix cannot read cleaner than its inputs.
- `feedLivestock` in `src/farmbench/tools/livestock/registry-livestock.ts` now runs
  the quarantine and contaminated-assay checks on every secondary `components` lot
  debited, not only the primary lot.

Evidence: `F6 — quarantine laundering` tests (2 cases) pass:
`mix_tmr refuses a quarantined component and propagates a suspect assay`,
`feed refuses a quarantined secondary component lot`. Existing TMR mixer tests in
`tests/unit/entity-readiness/equipment-tmr-mixer.test.ts` still pass.

Intentional behavior changes: quarantined/contaminated feed can no longer be
laundered through `mix_tmr` or a declared secondary feed component; suspect assays
propagate to the mixed lot.

### F7 — Low — Implemented and verified

`feedSafetyFollowup` in
`src/farmbench/tools/livestock/registry-livestock-followups.ts` now treats a
non-positive or non-safe-integer `lot.valueCents` as zero: it splices the lot and
returns `OK` with `{ disposed: true, valueCents: 0 }` without calling
`postLedgerEntry`. A positive-value lot still posts the balanced
`losses`/`inventory` entry.

Evidence: `F7 — feed-safety disposal on a zero-value lot` tests (2 cases) pass:
`a zero-value lot disposes without throwing and leaves the ledger unchanged`,
`a positive-value lot posts one balanced losses/inventory entry`.

### Resolved items re-verified

F1, F2 and F3 remain resolved in the current tree and were re-checked against
`src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock`,
`src/farmbench/engine/livestock-depth.ts#feedSafetyAssay` and the provider key/
description surfaces; `tests/ration-copper-safety.test.ts` passes unchanged.

### Documentation

`lat.md/nutrient-herd-detail.md` now describes the catalog-keyed
`FEED_HAZARD_PROFILES` table instead of the obsolete free-text-only list.
