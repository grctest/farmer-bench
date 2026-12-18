# Findings and fixes

Ranked by severity. Every finding is `source-verified` from the current tree unless marked `committed-artifact` or `historical`. No source, test, catalog, configuration or `lat.md` file was modified during this audit. No tests or dispatcher probe were run.

Severity rubric (from the prompt): **Critical** = core-loop blocker, state corruption, harness crash or money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

**Summary: 2 Critical, 2 High, 10 Medium, 5 Low (19 total).** No harness crash or money-mint was proven. The two Critical findings are the same root cause seen on both central tools: the provider-visible schemas omit the arguments that make the tools usable.

## Resolved since prior audit

- **F23-01 — FIXED (`source-verified`).** Prior defect: `sell_forage` honored a caller `cropId` over persisted storage provenance, letting certification/price be steered by a caller label. Current source `src/farmbench/tools/registry/markets.ts#marketsToolEntries` (`:841-853`) reads `provenanceCrop = lot.storageQuality?.cropId` first and passes it to `marketCropId`, falling back to the caller value only when no provenance exists; a conflicting caller `cropId`/`crop` is echoed in `ignoredArgs` (`:896-903`). Bale-minted lots always persist `storageQuality.cropId = windrow.cropId` (`forage.ts:1218-1219`). Positive regression: provenance `clover` + caller `alfalfa` → certification resolved for clover, `cropId` in `ignoredArgs`. Negative: matching caller value → no ignored entry; no provenance → caller value used without a false ignore.

---

## Critical

### F23-02 — `manage_forage` provider schema omits every functional argument
- **Where:** `src/farmbench/tools/registry.ts#mutationToolArgKeys:391-413`, `#fallbackInputSchema:434-465`, `#exportToolSchemas:1157-1217`, `#TOOL_REGISTRY:844-905`; tool entry `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries:35-369`; description `:43-44`; provider surface `src/farmbench/providers/prompt.ts#providerToolsForSession:1070-1088`.
- **Evidence:** `mutationToolArgKeys` keeps a key only when a word of the key appears in `description + name + action`. The description never contains "operation", "field", "crop", "storage", "note" or "budget", so the exported `additionalProperties:false` schema drops `operation`, `cropId`, `crop_id`, `fieldId`, `field_id`, `acres`, `storageId`, `storage_id`, `lotId`, `note`, `budget`. It instead advertises unrelated shared keys whose words match (`forage`, `lot`, `targetHeadDays`, `inventoryLotId`, …). The handler requires the dropped keys (`registry-work-order-forage.ts:54,58-59,63,93,211,227,238-239`). Dispatch validation is the broad domain schema (`registry.ts#validationInputSchema:876-903`, `VALIDATION_ARG_KEYS:638-653`), so the args are reachable at dispatch, but the model never sees them.
- **Impact:** a provider-driven agent following the advertised schema cannot issue a valid mow/rake/bale/test/budget call — the core loop is unreachable through the public tool surface. (Whether a model that guesses the names would still succeed at dispatch was **not re-probed**.)
- **Fix:** add a hand-written `inputSchema` to the `manage_forage` entry in `registry-work-order-forage.ts` covering `action`, `operation`, `fieldId`/`field_id`, `cropId`/`crop_id`/`forage`, `acres`, `storageId`/`storage_id`, `lotId`/`lot_id`, `targetHeadDays`, `note`/`budget`, and an action enum; or stop description-filtering recorded handler keys in `mutationToolArgKeys` and register `REQUIRED_TOOL_ARGS`/`CONDITIONAL_REQUIRED_TOOL_ARGS` entries.
- **Positive regression:** `exportToolSchemas().manage_forage.inputSchema.properties` contains `operation`, `fieldId`, `cropId`, `storageId`, `lotId`, `targetHeadDays`; a schema-valid `{action:'schedule',operation:'mow_forage',fieldId:'F-001'}` passes boundary validation and reaches the handler.
- **Negative regression:** `{action:'schedule',operation:'mow_forage',fieldId:'F-001',bogus:1}` is rejected with `/bogus`; `{action:'schedule',forage:'alfalfa'}` fails with a named `/operation` path rather than silently defaulting.

### F23-03 — `sell_forage` provider schema omits `product` and `quantity`
- **Where:** same schema path (`registry.ts#mutationToolArgKeys:391-413`); tool entry `src/farmbench/tools/registry/markets.ts#marketsToolEntries` `sell_forage` `:697-908`; description `:704-705`.
- **Evidence:** exported properties are `action, verb, inventoryLotId, lot_id, priceCentsPerBu, price_basis, …` plus `dry_run`; `product`, `productId`, `crop`, `lotId`, `quantity`, `quantityKg` are absent. `priceCentsPerBu` is advertised although the handler never reads it (`markets.ts:706-906`). Handler requires `product ∈ {hay,silage}` (`:708-715`) and finite positive quantity (`:716-731`).
- **Impact:** the advertised schema cannot express a sale; the one tool that settles hay is unusable through the public surface. A separate misleading price key invites a caller-price exploit attempt (which the handler correctly ignores).
- **Fix:** add a hand-written `inputSchema` to the `sell_forage` entry with `product`/`productId`, `quantityKg`/`quantity`, `lotId`/`inventoryLotId`, `cropId`, and add `sell_forage: [['product'],['quantityKg']]` to `REQUIRED_TOOL_ARGS` (`registry.ts:491-608`); remove `priceCentsPerBu` from the advertised keys.
- **Positive regression:** a schema-valid `{product:'hay',quantityKg:100}` reaches the handler and completes a sale at the engine price.
- **Negative regression:** `{inventoryLotId:'L1'}` is rejected at the boundary with `/product` and `/quantityKg`; `{...valid, priceCents:1}` yields `ignoredArgs:['priceCents']` and an unchanged price.

---

## High

### F23-04 — Root cause: generated mutation schemas derive keys from description words
- **Where:** `src/farmbench/tools/registry.ts#argWords:281-287`, `#mutationToolArgKeys:391-413`, `#canonicalArgKeys:294-301`, `#fallbackInputSchema:434-465`; raw key table `input-schema-fallbacks.ts` (`tools.manage_forage`, `tools.sell_forage`); shared keys `COMMON_TOOL_ARG_KEYS:1199-1357`.
- **Evidence:** the description filter simultaneously drops documented handler keys (F23-02/03) and admits unrelated shared keys whose words happen to match (`age_days`, `bunkCmPerHead`, `predictedFloweringDay`, `forageTarget`, `priceCentsPerBu`). `handlerArgSurfaceFor:680-698` treats the shared keys as honoured, so `unsupportedToolArgs` (`tool-validation.ts:134-160`) does not flag them. `CHANGELOG.md:121` records this was an intentional narrowing, but it silently broke tools whose descriptions do not name their args.
- **Impact:** catalog-wide schema drift; both central forage tools are unusable and unrelated keys are advertised as if functional.
- **Fix:** drive mutation schemas from a per-tool recorded allowlist (`handlerArgSurfaceFor`/`TOOL_ARG_KEYS_BY_NAME`) rather than `argWords(description)`, and keep the action verb; add a local audit test that every `stringArgAny`/`numberArg`/`input[...]` key in a handler appears in its exported `inputSchema.properties`.
- **Positive regression:** for every mutation tool, every handler-read key is in the exported schema.
- **Negative regression:** an unread shared key (`age_days` on forage tools) is removed from the schema or rejected with `unsupportedArgs`.

### F23-13 — `assertForageState` range checks admit `NaN`
- **Where:** `src/farmbench/engine/state/invariants-extra.ts#assertForageState:1672-1740`, specifically `:1677-1680` (moisture/quality), `:1681-1682` (`cutDay`), `:1703-1705` (`valueCentsPerKg`, moisture), `:1733` (`resultDay`), `:1737` (`budget.targetHeadDays`).
- **Evidence:** these use `x < 0 || x > limit` comparisons, which are false for `NaN`; only `quantityKg`, `cutAcres`, `cutYieldKgHa` use `Number.isFinite` (`:1684,1688,1699`). `valueCentsPerKg` has no finiteness check at all. A `NaN` value stamps `inventory.valueCents = quantityKg * valueCentsPerKg` (`forage.ts:1215`) and can trip `assertSafeInteger` in scoring (`scoring.ts:1008-1010`) or publish `NaN` to the agent.
- **Impact:** a malformed seam writes can corrupt state/NAV or crash a later invariant pass — state corruption, High. All current writers use finite inputs, so this is a latent/forged-state hole, not an observed live defect.
- **Fix:** wrap every numeric field check with `Number.isFinite(...) &&` (and `Number.isSafeInteger` for day/year/head-day counters) before range comparisons.
- **Positive regression:** a hand-built state with `valueCentsPerKg: NaN` or `moisturePct: NaN` throws at `assertStateInvariants`.
- **Negative regression:** boundary values (0, 100, 365, exact caps) still pass.

---

## Medium

### F23-05 — No required-argument groups for either forage tool
- **Where:** `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS:491-608`, `#CONDITIONAL_REQUIRED_TOOL_ARGS:613-635`, `#withRequiredArgs:738-786`.
- **Evidence:** no `manage_forage` or `sell_forage` entry, so empty/action-only calls pass boundary validation and fail only inside handlers with plain codes (`registry-work-order-forage.ts:56,364`; `markets.ts:709-715,721-731`) instead of named validation paths.
- **Impact:** agent friction and weaker repair signals.
- **Fix:** add action-scoped conditional groups (`schedule` ⇒ operation + fieldId; `test` ⇒ lotId; `budget` ⇒ targetHeadDays; `sell_forage` ⇒ product + quantityKg), leaving `status` argument-free.
- **Positive regression:** `{}` → boundary `VALIDATION_ERROR` naming `/operation` or `/product`. Negative: `{action:'status'}` still succeeds.

### F23-07 — Omitting `lotId` sells the first hay/silage lot
- **Where:** `src/farmbench/tools/registry/markets.ts#marketsToolEntries` `sell_forage` invoke `:732-748`.
- **Evidence:** with no `lotId`, `.find(candidate => productId === product && quantity > 0)` selects the first lot; no check for multiple matches or lot-specific RFV/moisture/lien status.
- **Impact:** with several hay lots the caller cannot control which is liquidated; a high-RFV or pledged lot can be sold unexpectedly.
- **Fix:** when `lotId` is empty and ≥2 eligible lots exist, return `AMBIGUOUS_LOT` listing candidate ids; keep the single-lot shortcut.
- **Positive regression:** two lots, no `lotId` → coded refusal with both ids; explicit `lotId` → correct lot sold. Negative: one lot, no `lotId` → still settles.

### F23-09 — Bale loop can never mint silage; advertised silage branch is dead
- **Where:** `src/farmbench/engine/forage.ts#baleForage:1140-1141` and `#FORAGE_CROPS:73-96`, `#isForageCropId:102-104`; sale advertisement `markets.ts:708-715`; reachable alternative `field-work.ts#manage_pasture cut:1605-1658`.
- **Evidence:** `productId = windrow.cropId === 'corn_silage' ? 'silage' : 'hay'`, but `corn_silage` is not a `ForageCropId`, so the bale path always mints `hay`. The only silage lots come from `manage_pasture action=cut forage=silage`, which mints no provenance forage lot and no `storageQuality`.
- **Impact:** an agent following "mow/rake/bale → sell hay or silage" cannot produce silage via `manage_forage`; provenance/ lab/ RFV gates apply only to hay lots from baling.
- **Fix:** either add a plantable, forage-eligible silage crop id to `FORAGE_CROPS` (with catalog handling bands) so the branch is live, or remove `corn_silage` from `baleForage` and document that `manage_forage` produces hay only (silage via `manage_pasture`).
- **Positive regression:** bale an eligible silage crop → a `silage` inventory lot plus provenance lot. Negative: alfalfa bale still produces only `hay`.

### F23-11 — Forecast-derived windrows/cut window lack advisory labels
- **Where:** `src/farmbench/engine/observe.ts#v6ObservationViews.forage:571-595`; `advisoryFieldList:4224-4233`.
- **Evidence:** `forage.windrows[].cureAdvice` and `forage.cutWindow` are derived from `dailyWeather` (seeded forecast) but carry no `basis`/`settlementInput:false`, and are absent from `advisoryFieldList`, unlike weather fields (`observe.ts:4241-4256`).
- **Impact:** an agent may treat cure advice as a guaranteed settlement outcome and time a sale against it.
- **Fix:** add `basis: 'advisory-projection'`, `settlementInput: false` to the forage projection arrays and list them in `advisoryFieldList`.
- **Positive regression:** `obs.forage.windrows[0].basis === 'advisory-projection'`. Negative: a settlement reader ignores these fields (no behavior change).

### F23-12 — Forage status alerts carry no `enablingTool`
- **Where:** `src/farmbench/engine/forage.ts#forageAlerts:1682-1736`; `observe-alerts.ts#salesAlertEnablingTool:4591-4624`; fan-in `observe-views.ts:5091-5102`.
- **Evidence:** alert objects contain only `id/kind/message/severity`; the inference only derives `enablingTool` from an existing field, the sales-alert map (no `forage:` case) or a `/call (\w+)/` regex. The combustion message "inspect with manage_forage" does not match. Notice codes `FORAGE_COMBUSTION`/`FORAGE_BALE_BLOCKED` map to `manage_forage` but are not applied to these alert ids.
- **Impact:** a high-severity combustion or cover-shortfall alert reaches the agent with no actionable next tool.
- **Fix:** add explicit `enablingTool: 'manage_forage'` (cover → `manage_livestock`/`manage_forage`) in `forageAlerts`, or add a `forage:` prefix case in `salesAlertEnablingTool`.
- **Positive regression:** every `obs.alerts` entry whose id starts `forage:` has a registered enabling tool. Negative: non-forage alert inference unchanged.

### F23-14 — No year/tick persistence validation on forage dates
- **Where:** `src/farmbench/engine/state/invariants-extra.ts#assertForageState:1652-1740`; dates in `forage.ts:204,221-222,241-242,251-252`.
- **Evidence:** `cutYearIndex`, `harvestedYearIndex/Day`, `orderedYearIndex/Day` and `budget.setYearIndex/setDay` are never checked against `state.clock`. `daysCuring = todayOrdinal − (cutYearIndex*365 + cutDay)` (`forage.ts:671-674`) can go negative with stale/future dates. `assertSummaryInvariants` (`invariants.ts:243-273`) has no forage check.
- **Impact:** year-boundary staleness can corrupt cure aging/provenance and silently persist.
- **Fix:** add `cutYearIndex ≤ clock.yearIndex`, `harvestedYearIndex/Day` and `orderedYearIndex/Day` within range and ≤ now, and budget date bounds; optionally a per-tick check.
- **Positive regression:** a future-dated windrow or stale forage row throws at the phase-boundary assertion. Negative: current-year records still pass across the day-365 rollover.

### F23-15 — Lab tests weakly validated; sequences unreconciled
- **Where:** `src/farmbench/engine/state/invariants-extra.ts#assertForageState:1659-1662,1732-1736`.
- **Evidence:** no test-id uniqueness, no referential check that `test.lotId` names a real forage lot, no `rfv` bounds, no `resultDay ≥ orderedDay` relation; `lotSequence`/`testSequence` are only safe-int ≥0 with no "behind live ids" check (contrast `assertValueAddedState:1003-1008`).
- **Impact:** a forged test with inflated `rfv` could raise a lot's sale value with no owning lot; id reuse after pruning is only guarded by live writers, not the invariant.
- **Fix:** enforce unique test ids, `lotId` referential integrity, `rfv ∈ [0,200]` when present, `resultDay >= orderedDay`, and sequence ≥ max live id suffix.
- **Positive regression:** duplicate test id or a test naming a missing lot throws. Negative: valid resolved/unresolved tests pass.

### F23-16 — Lot storage/field linkage only enum-checked
- **Where:** `src/farmbench/engine/state/invariants-extra.ts#assertForageState:1695-1731`.
- **Evidence:** lot `storageId` is only checked against the enum; no check that a barn/bunker asset exists or has capacity; lot `fieldId` is never checked against real fields (windrow `fieldId` is, at `:1673-1675`); linkage to an inventory row is optional even for non-depleted lots (the comment allows a missing row only for sold rows). `rainHits` and `status` enum are unvalidated.
- **Impact:** NAV can count hay whose inventory row vanished, and the agent can see a storage band with no physical asset.
- **Fix:** require a real field, a known storage asset with capacity, `status ∈ {curing,ready,baled}`, finite `rainHits ≥ 0`, and inventory linkage for every non-depleted lot.
- **Positive regression:** a lot naming an unknown field/storage, or a non-depleted lot missing its inventory row, throws. Negative: a sold-and-retained provenance row with a missing inventory row still passes.

### F23-17 — `sell_forage_byproduct` lever ignores baled hay lots
- **Where:** `src/farmbench/engine/profit-opportunities.ts#case 'sell_forage_byproduct':651-664`; `tools/registry/profit-levers.ts#get_profit_levers:17-82`.
- **Evidence:** the lever checks standing forage crops or inventory seed/byproduct lots but not `extendedSystems.forage.lots` with `!depleted && quantityKg > 0`. It is a `PERSONA_CRITICAL_OPPORTUNITY_ID` (`observe.ts:139`), so a false negative consumes a reserved slot.
- **Impact:** an agent holding sellable baled hay is told no forage sale lever is available and may never discover `sell_forage`.
- **Fix:** include live forage lots in the availability predicate.
- **Positive regression:** after baling with no standing crop, `get_profit_levers` reports `sell_forage_byproduct` available. Negative: with no forage lot and no stand it stays unavailable.

### F23-18 — No aging/expiry alert for hay lots
- **Where:** `src/farmbench/engine/observe-alerts.ts#valueAddedAlerts:2229-2301`, `VALUE_ADDED_PENDING_EXPIRY_DAYS:2226`; fan-in `observe-views.ts:5060,5074`.
- **Evidence:** a 7-day pending-expiry alert exists for value-added batches only; no analogous alert reads `extendedSystems.forage.lots`, despite nightly spoilage and combustion risk on those lots.
- **Impact:** hay spoils silently while value-added batches get a deadline; NAV haircut is a surprise.
- **Fix:** add a bounded forage-lot aging/risk alert naming `sell_forage`/`manage_forage` with a deadline, wired into the observation alert fan-in.
- **Positive regression:** a lot approaching a defined shelf/risk horizon emits an alert with an enabling tool. Negative: a fresh dry lot emits none.

---

## Low

### F23-A — Night spoilage consumes inventory without posting the matching ledger loss
- **Where:** `src/farmbench/engine/forage.ts#advanceForageNight:820-822` (contrast the balanced combustion branch `:852-874`); `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity:873-917`.
- **Evidence:** spoilage calls `consumeInventoryQuantity` (which pro-rates `quantity`/`valueCents` and posts no ledger) with no `postLedgerEntry`; the combustion branch immediately below posts `losses` debit / `inventory` credit. `crop-quality.ts#advanceCropQualityNight:1396-1405` skips quantity reduction for `nightlySpoilageOwned: true` lots, so no other pass compensates. The prior implementation note labelled this Low and it remains open.
- **Impact:** inventory asset value drops without a balancing expense entry; ledger/inventory parity and financial reports drift deterministically each spoiling night.
- **Fix:** after the spoilage `consumeInventoryQuantity`, post `postLedgerEntry(ledger, clock, \`Forage spoilage loss ${lot.id}\`, [{losses,debit, round(lossKg*lot.valueCentsPerKg)}, {inventory,credit,same}])`, mirroring the combustion branch; factor a shared helper for both.
- **Positive regression:** a night with `lossKg > 0` posts exactly one balanced spoilage entry and reduces quantity/value once. Negative: `lossKg === 0` posts none; a combustion-only night posts exactly one combustion entry, no spoilage entry.

### F23-06 — `crop` alias collision in `sell_forage`
- **Where:** `src/farmbench/tools/registry/markets.ts#marketsToolEntries` `sell_forage` `:708` (product alias) and `:841` (caller provenance crop).
- **Evidence:** `crop:'alfalfa'` with no `product` fails the `hay|silage` check; the same key also feeds `callerForageCrop`.
- **Impact:** ambiguous provenance/product intent; Low.
- **Fix:** drop `crop` from the product alias list, or treat `crop` as provenance only when `product` is supplied.
- **Positive regression:** `{product:'hay',quantityKg:50,crop:'alfalfa'}` sets provenance without misparsing. Negative: `{crop:'alfalfa',quantityKg:50}` is rejected with `/product`.

### F23-08 — Wet-bale gate is tool-local, not in shared settlement
- **Where:** `src/farmbench/tools/registry/markets.ts#sell_forage:788-795` (only caller of `forage.ts#forageLotSaleBlockReason`); `src/farmbench/engine/markets.ts#sellSpotLot:991-999` (graded/unsafe only).
- **Evidence:** `sellSpotLot` has no wet-bale/refusal check; other outlets would settle a wet hay lot though today `sell_spot` lacks a hay/crop quote (`markets-tool-sell-spot.ts:271-285`).
- **Impact:** defense-in-depth gap; Low because no currently reachable outlet bypasses it.
- **Fix:** centralize the predicate into `market-sale-paths.ts#settledLotPriceCents` / `cropQualityRefusal` for `hay`/`silage`; keep `forage.ts#forageLotSaleBlockReason` as the shared source.
- **Positive regression:** a wet hay lot passed to any `sellSpotLot`-backed outlet returns the wet-bale refusal. Negative: a dry tested lot settles normally.

### F23-10 — `manage_forage status` lists baled windrows while observation filters them
- **Where:** `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries:277-291` vs `src/farmbench/engine/observe.ts#v6ObservationViews.forage:589-593`.
- **Evidence:** the tool calls `projectForageWindrows(current?.fields ?? [], ...)` with all records; observation applies `.filter(w => w.status !== 'baled')`.
- **Impact:** after baling the tool still shows a retired windrow with cure advice — localized drift; Low.
- **Fix:** apply the same `status !== 'baled'` filter in the tool's status branch.
- **Positive regression:** after a bale, tool `windrows` excludes the baled field. Negative: active curing/ready windrows still appear.

### F23-19 — Persisted forage lots/tests/budget absent from `observation.forage`
- **Where:** `src/farmbench/engine/observe.ts#v6ObservationViews.forage:571-595`.
- **Evidence:** the observation publishes projections and counts only; `ForageLotRecord` fields (`testedRfv`, `quantityKg`, `depleted`, `storageId`) and tests/budget are not in it, though `manage_forage#status` exposes them.
- **Impact:** an agent building from `get_observation` alone must call `manage_forage status` blindly to triage a wet/untested lot; Low.
- **Fix:** add bounded `lots`/`tests`/`budget` slices with `enablingTool: 'manage_forage'`.
- **Positive regression:** `obs.forage.lots[0].testedRfv`/`quantityKg` visible. Negative: observations without a forage seam stay unchanged.
