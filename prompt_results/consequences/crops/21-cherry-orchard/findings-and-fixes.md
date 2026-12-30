# Findings and fixes — cherry orchard block

Re-derived 2026-12-28 from current source (`412ab859d…`). Evidence class for every finding is **source-verified**; no runtime probe was authorized. Severity definitions follow the shared consequence contract: Critical = free value/duplicate settlement/identity break; High = a documented consequence is unreachable or a value/observation contract is materially wrong; Medium = a real gap that distorts value or steering but is bounded; Low = documentation/guard/UX-quality gap.

## Resolved since prior audit

- The prior `prompt_results/consequences/crops/21-cherry-orchard/` content was a static-anchor stub, not a finding set: `README.md` claimed "16/16 source anchors resolve; 0 cited symbols have no occurrence beyond their declaration", `findings-and-fixes.md` stated "No static-reference findings were found", and `verification.md` listed only anchor presence. There were therefore **no prior substantive findings** to mark resolved or open.
- Re-checked and still true: every anchor named by the prompt resolves in the current tree (see `verification.md`).
- New in this pass (were not identified by the stub): F1–F9 below.

## Findings (severity-ranked)

### F1 — High — A skipped bearing harvest leaves no persisted marker at the time of the skip

- **File / symbol**: `src/farmbench/engine/perennial-blocks.ts#recordBlockSkippedYear` (line 853) and `#backfillSkippedYears` (line 931); caller check over the repository (`src/`): only `harvestBlock` → `backfillSkippedYears` writes `{skipped:true}`; there is **no production caller** of `recordBlockSkippedYear`.
- **Caller chain**: `harvest_perennial_block` → `harvestBlock` → `recordBlockYield` → `backfillSkippedYears` (on a *later* harvest). Nothing runs at day 365 / year rollover.
- **Persisted before/after**: before a skipped bearing year: `yieldHistory` has older entries; after rolling the year with no harvest: **unchanged** (no `skipped` entry). Only after a subsequent harvest does `backfillSkippedYears` insert `{year, score:0, skipped:true}` for the gap.
- **Ledger / NAV effect**: none (the marker is not a monetary charge). The gap is therefore invisible to the status/history contract during the year and at rollover, contrary to `lat.md/crops.md` ("skipped years persist via `recordBlockSkippedYear`").
- **Evidence class**: source-verified (repository-wide symbol search; no caller).
- **Exact fix**: add a year-end pass (e.g. in `src/farmbench/engine/finance/lifecycle-night.ts` or a dedicated `perennialBlocksNight` invoked from `src/farmbench/engine/finance-system.ts#createFinanceSystem` on `clock.day === 365`) that, for every bearing block with no real harvest record for `clock.yearIndex`, calls `recordBlockSkippedYear(state, field.id, clock, clock.yearIndex)`; reuse that function inside `backfillSkippedYears` so there is one writer. Do not mark a year when a real harvest record exists or when a skipped marker already exists.
- **Positive regression**: advance to day 365 with a bearing cherry block and no harvest call → `get_perennial_status`/`get_field_status` shows a `skipped` entry for the ending year; a later harvest keeps it and adds the real record; factor excludes it. **Negative regression**: harvest once in the year → the day-365 pass does not add a skipped marker; a second night pass does not duplicate it (idempotent); an advisory-only record does not count as a real harvest.

### F2 — High — A refused `sample`-grade fruit lot keeps 65% book value in NAV

- **File / symbol**: `src/farmbench/engine/perennial-blocks.ts#harvestBlock` (lot creation, `:1060-1085`), `#sellPerennialFruitLot` (refusal, `:1150-1152`), `src/farmbench/engine/scoring.ts#refusedLotNavHaircutCents` (`:803`), `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock` (`:625`) / `#UNSOUND_LOT_GRADES` (`:561`).
- **Caller chain**: `harvest_perennial_block` → `harvestBlock` creates a `sample` lot with `valueCents = round(q×90×0.65)` and no `refusalReason`; `sell_perennial_fruit` refuses it; donation/processing/forced sale route to `disposePerennialFruitLot` (2,500¢). `computeNav` prices all inventory at `lot.valueCents`; `refusedLotNavHaircutCents` checks `lotGradeHoldQuarantineBlock` + `refusalReason` and does not recognize `sample`; `lotGradeHoldQuarantineBlock` does not include `sample` in `UNSOUND_LOT_GRADES`.
- **Persisted before/after**: after a low-quality harvest the lot exists with a positive `valueCents` and no refusal stamp; `sellPerennialFruitLot` does not mutate state on refusal, so the value stays; only disposal removes it and charges 2,500¢.
- **Ledger / NAV effect**: NAV inventory is overstated by the full 65% book value of an unsellable lot in both bases; forced-liquidation NAV is 0.85 of that instead of 0. Disposal reduces NAV by that value plus 2,500¢ and cash by 2,500¢. This contradicts `lat.md/scoring.md`'s "refused or unsellable inventory lots receive a persisted haircut".
- **Evidence class**: source-verified.
- **Exact fix**: in `harvestBlock`, when `grade` is in `FRUIT_REFUSED_GRADES`, stamp `refusalReason: FRUIT_QUALITY_REFUSAL_CODE` on the lot (the existing field `lotGradeHoldQuarantineBlock` reads) so `refusedLotNavHaircutCents` applies a 100% haircut (`UNSOUND_LOT` path); alternatively add a perennial-grade branch to `refusedLotNavHaircutCents` that treats `FRUIT_REFUSED_GRADES` as fully unsellable. Keep `sellPerennialFruitLot` refusing and `disposePerennialFruitLot` as the only clearing path.
- **Positive regression**: harvest at factor < 0.7 (e.g. missed prune + 100% load) → lot grade `sample`, `refusalReason` set, `computeNav` inventory/haircut nets the lot to zero; disposal clears once at 2,500¢. **Negative regression**: factor ≥ 0.7 → US No. 2/No. 1 lot with no refusal stamp and full book value unchanged by the haircut.

### F3 — Medium — Block disease pressure has no live writer; spread exists only as a dormant successor consumer

- **File / symbol**: `src/farmbench/engine/perennial-blocks.ts#recordBlockDiseasePressure` (`:789`), `#orchardReplantSuccessorPressure` (`:818`), `#blockStandHealth01` (`:779`); `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` (`:1743`, `cherry:'orchard_replant'`).
- **Caller chain**: repository-wide search finds **no caller** of `recordBlockDiseasePressure` outside the module; `orchardReplantSuccessorPressure` is called only from `establishBlock` and can be non-zero only if a prior block already stored a `diseasePressurePct` (which nothing writes in-season). `perennialBlockFactor` and `perennialBlockAlerts` read the stamp.
- **Persisted before/after**: a freshly established cherry block has no `diseasePressurePct` unless it follows a block that already had one; a block can never acquire disease in-season through any public tool.
- **Ledger / NAV effect**: none directly; the factor and the replant-pressure alert are dormant until a stamp exists.
- **Evidence class**: source-verified.
- **Exact fix**: wire a single live writer from the agronomy per-field tick (`createAgronomySystem`) using a published weather/wetness-driven pressure table, or add an explicit public diagnostic/management tool that calls `recordBlockDiseasePressure`; keep the provisional disclosure. If an in-season model is out of scope, remove the dead writer from the documented promise rather than leaving it as if live. The existing `orchardReplantSuccessorPressure` consumer already prices the removal/replant exit.
- **Positive regression**: stamp a cherry block at 60% via the new live caller → factor × `perennialBlockHealthFactor(0.4)=0.91` (0.85+0.06), `perennial:disease:<fieldId>` high; remove it and replant next year → successor `diseasePressurePct = 37` (0.62 × 0.60), field-history row carried. **Negative regression**: a clean block stays at 100% stand health (factor multiplier exactly 1) and emits no disease alert; a clean predecessor yields `successorDiseasePressure` absent/0.

### F4 — Medium — `get_perennial_status` omits the required `noMonetizationPath` field

- **File / symbol**: `src/farmbench/tools/registry/perennial-blocks.ts#get_perennial_status` (`:639-731`); compare `#get_perennial_profiles` (`:582-636`, `noMonetizationPath: profile.bearingAgeYears > 1`, `inHorizonSaleOutlet`) and `get_crop_guide` (`src/farmbench/tools/registry/observability.ts:2143`).
- **Caller chain**: read-only tool → `perennialBlockAlerts(state).length` + per-block rows from `state.fields`; block rows publish `paybackBeyondHorizon` but no `noMonetizationPath`.
- **Persisted before/after**: none (read-only).
- **Ledger / NAV effect**: none; steering/visibility gap only. The prompt explicitly requires `get_perennial_status` to report `noMonetizationPath` for this profile.
- **Evidence class**: source-verified.
- **Exact fix**: in the `get_perennial_status` block-row builder add `noMonetizationPath: profile.bearingAgeYears > 1` and `inHorizonSaleOutlet: profile.bearingAgeYears <= 1 ? 'sell_perennial_fruit' : null`, mirroring `get_perennial_profiles`; optionally add it to `perennialBlockView` and `FieldObservation.perennialBlock`.
- **Positive regression**: `get_perennial_status` on an established cherry block returns `noMonetizationPath:true` along with `paybackBeyondHorizon:true`; on a strawberry block returns false plus the sale outlet. **Negative regression**: a field with no block returns no row (no phantom block).

### F5 — Low — `nextTool` can name a care action whose window is closed

- **File / symbol**: `src/farmbench/engine/perennial-blocks.ts#perennialBlockView` (`:1760-1785`, `nextTool` selection).
- **Caller chain**: `get_field_status` / `observe-alerts` → `perennialBlockView`; `nextTool` is copied into `FieldObservation.perennialBlock.enablingTool` (`observe-alerts.ts:4424`).
- **Persisted before/after**: none (read-only).
- **Ledger / NAV effect**: none; an agent can follow `prune_perennial_block`/`thin_perennial_fruit` outside the window and receive `PRECONDITION_FAILED`.
- **Evidence class**: source-verified.
- **Exact fix**: gate `nextTool` on `pruneWindowOpen` / `thinWindowOpen`; while closed return `'end_day'` (or a `wait` sentinel) and keep `pruneNextOpenDay`/`thinNextOpenDay` as the actionable detail. Alternatively make the enabling tool `prune_perennial_block` only when the call would succeed.
- **Positive regression**: day 200 (windows closed) with overdue prune/thin → `nextTool` is `end_day`/wait and the view publishes `pruneNextOpenDay:355`, `thinNextOpenDay:105`; day 360 with prune due → `nextTool:'prune_perennial_block'` and the call succeeds. **Negative regression**: a freshly pruned/thinned block in the same season returns `end_day` (no repeat action).

### F6 — Low (missing seam) — No cold-chain or holding-time consequence for fruit lots

- **File / symbol**: `src/farmbench/engine/perennial-blocks.ts#FRUIT_INSTANT_SALE_BASIS` (`:307`), `#sellPerennialFruitLot` (`:1124`); `InventoryLotState` (`src/farmbench/engine/state/storage-state.ts`) carries no fruit-quality/cooler field; the cooler gates in `src/farmbench/tools/registry/market-channels.ts` and `src/farmbench/engine/infrastructure-assets.ts` apply to flower lots.
- **Caller chain**: harvest → lot with instantaneous settlement basis; no `store_fruit`/cooler tool reads it; `sellPerennialFruitLot` settles at book value with `holdingWindow:'none'`, `holdingTimeDiscountCents:0`.
- **Persisted before/after**: none — holding warm/long changes no state.
- **Ledger / NAV effect**: none; the market cannot discount a poorly stored fruit lot.
- **Evidence class**: source-verified.
- **Exact fix**: add an optional persisted fruit-holding record on `InventoryLotState` (harvest day, cooler id, temperature), reuse the published cooler refusal/holding mechanics from `infrastructure-assets.ts#COOLER_FULL_CODE`, and apply a bounded holding-time/quality discount inside the shared settlement authority `sellPerennialFruitLot` (and the shared grade resolver) rather than a second price path. Keep `FRUIT_INSTANT_SALE_BASIS` for the unstamped legacy case so existing saves remain neutral.
- **Positive regression**: a warm/uncooled sample/No.2 lot held past the published window is discounted or refused at sale; a cooled lot keeps its basis. **Negative regression**: a freshly sold lot on the harvest day is unaffected; no caller-supplied label changes the settlement.

### F7 — Low — `disposePerennialFruitLot` does not enforce the lien guard

- **File / symbol**: `src/farmbench/engine/perennial-blocks.ts#disposePerennialFruitLot` (`:1256`); call sites `src/farmbench/tools/registry/community.ts:1471` (donation) and `src/farmbench/tools/registry/value-added-processing.ts:134` (processing); the forced-sale outlet does check `lienSaleStatusForLot` before disposing (`market-channels.ts:752-760`).
- **Caller chain**: donation/processing on a refused lot → `disposeRefusedLotForDonation`/`Processing` → `disposePerennialFruitLot` with no lien check; the direct tool surface has no standalone disposal tool, so these outlets are the route.
- **Persisted before/after**: a pledged refused lot can be removed and `losses/cash` 2,500¢ posted without a lien release.
- **Ledger / NAV effect**: no cash mint, but pledged collateral is destroyed; the lien's collateral reference is orphaned.
- **Evidence class**: source-verified.
- **Exact fix**: in `disposePerennialFruitLot`, call `lienSaleGuard(state.programsState?.applications ?? [], lot.id)` (or `lienSaleStatusForLot`) and return `{ok:false, code:'SALE_REQUIRES_LIEN_RELEASE'}` with `enablingTool` before posting; alternatively add the guard in both donation and processing helpers before calling dispose. Keep the forced-sale path's existing guard.
- **Positive regression**: pledged sample lot at donation/processing → `SALE_REQUIRES_LIEN_RELEASE`, lot remains, no ledger line; after `pay_off_lien`/`release_lien` the disposal posts once at 2,500¢. **Negative regression**: unpledged lot disposes exactly once; a second call returns `NO_SUCH_LOT`.

### F8 — Low — `perennialBlockView` return type omits fields it returns

- **File / symbol**: `src/farmbench/engine/perennial-blocks.ts#perennialBlockView` declared return type (`:1523-1584`) vs returned object (`:1647-1738`) — `bearingYearIndex`, `trainingSystemYieldFactor` and `structureValueCents` are returned but not declared; consumers read them at `src/farmbench/engine/observe-alerts.ts:4380-4395` and the `FieldObservation` shape declares them (`src/farmbench/engine/observe.ts:1675-1703`).
- **Caller chain**: `perennialBlockView` → `observe-alerts.ts` field projection / `get_field_status`; static type checking would reject the undeclared properties (excess-property check), and downstream callers rely on hand-added optional fields.
- **Persisted before/after**: none.
- **Ledger / NAV effect**: none.
- **Evidence class**: source-verified.
- **Exact fix**: add `readonly bearingYearIndex: number; readonly trainingSystemYieldFactor: number; readonly structureValueCents: number;` to the `perennialBlockView` return type and align `FieldObservation.perennialBlock` optionality. (Do not run typecheck here; this is a static reading.)
- **Positive regression**: a type-level test asserts the returned type includes the three fields and `get_field_status` publishes them. **Negative regression**: a field without a block returns `undefined` from `perennialBlockView` and publishes no `perennialBlock`.

### F9 — Low (design boundary) — Thinning cannot correct an over-load in the same season; load has no lower bound

- **File / symbol**: `src/farmbench/engine/perennial-blocks.ts#thinFruit` (`:565-609`).
- **Caller chain**: `thin_perennial_fruit` validates `0 ≤ cropLoadPct ≤ 100`, gates the window and `lastThinYearIndex === yearIndex`.
- **Persisted before/after**: `cropLoadPct` accepts 0; there is no lower penalty for thinning below 68; a mistaken 100% load cannot be corrected by a second paid thin until next year's window.
- **Ledger / NAV effect**: no free cash; the player can set load 0 for free and the factor stays at target; an overload is not recoverable in-season.
- **Evidence class**: source-verified.
- **Exact fix**: either clamp the accepted target to a documented minimum (e.g. ≥ target) or allow a second paid correction call in the window with an additional `PERENNIAL_OWNER_HOURS`/cost surcharge; document the chosen boundary. (No change required for the main cherry consequence chain.)
- **Positive regression**: load 0 below target does not improve the factor past the target (no penalty/bonus inversion). **Negative regression**: a 100% load in year N cannot be silently reset by `prune` or rollover; it persists into year N+1 until a paid in-window thin.

## Security / anti-mint cross-check

No Critical finding. The refused sample NAV carry (F2) is the only route where an unsellable asset retains a positive value; it does not mint cash. All duplicate/replay paths refused before ledger posting; no caller price/grade/lot label reaches settlement; no in-horizon cherry sale exists (NOT_BEARING), so no fake yield claim can be made.
