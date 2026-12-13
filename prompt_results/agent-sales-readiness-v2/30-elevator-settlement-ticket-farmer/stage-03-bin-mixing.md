# Stage 3 - Bin mixing

**Question:** does mixing lots with different qualities change the ticket grade or price, or is it cosmetic?

**Answer:** it is real but inconsistent. The grade-ladder step reaches price; the dedicated mixing dockage line and the preview that advertises it do not.

## What works (source-verified)

- At settlement, moisture spread is computed across lots sharing the received lot's provenance structure (`originStructureId` or `storageStructureId`, `src/farmbench/tools/registry/logistics.ts:1679-1710`) and `binGradeAfterMixing` steps the effective grade (`logistics.ts:1739`; helper `src/farmbench/engine/elevator.ts:852-869`). The stepped grade is passed into `settledLotPriceCents` (`logistics.ts:1754-1791`), so the market quote is haircut by the grade's canonical discount (`src/farmbench/engine/market-sale-paths.ts:398-406`).
- The same helper is used by the Night storage pass through `settlementGradeAfterStorage` (`src/farmbench/engine/market-system.ts:723-727`; helper `elevator.ts:1172-1179`), and the aged grade is **persisted** on the lot (`market-system.ts:748-757`).
- Night shrink also prices the mixing share into bushel loss (`market-system.ts:676-682`; `src/farmbench/engine/drying.ts#grainNightShrinkLoss`), so mixing is not merely a label at Night.

## What is broken or missing for an agent

1. **The published mixing dockage helper is dead (F30-04).** `binMixingDockageCents` (`elevator.ts:371-388`) has zero callers in `src/` outside its definition (only a comment at `observe-views-slices.ts:279`). `SettlementTicketInput.mixingDockageCents` (`elevator.ts:894`) and the `bin_mixing_dockage` line (`elevator.ts:957`) are never supplied by any caller - the settlement ticket input at `logistics.ts:1971-1981` has no mixing field. The orientation preview `elevatorDockagePreview` (`observe-views-slices.ts:281-331`) still publishes a `binMixingDockagePct` derived from the dead formula, so the agent is shown a dockage that settlement will never charge.
2. **Two different "bin" scopes (F30-05).** Night treats every lot whose `storageStructureId` is the virtual elevator id `'elevator'` as co-stored (`market-system.ts:600-652`; `ELEVATOR_RECEIVING_STRUCTURE_ID` at `src/farmbench/engine/state/invariants.ts:683`) - all received lots share that id - while settlement uses the farm `originStructureId`. The two passes therefore downgrade for different reasons and can disagree in both directions.
3. **The same spread can be applied twice (F30-05).** Night persists one ladder step (`market-system.ts:714-727`), then settlement applies `binGradeAfterMixing` again to the already-aged grade (`logistics.ts:1738-1739`). A 2-5 point spread therefore moves a US No. 1 lot to US No. 2 at Night and to US No. 3 at settlement.
4. **Mixing evidence disappears when the mate is sold (F30-05).** Settlement only sees mates still in `state.inventory`. If the first mixed lot is settled/consumed, the second lot's origin spread is recomputed as zero and the downgrade is lost.
5. **The downgrade can be an upgrade (F30-01).** `binGradeAfterMixing` maps any grade outside the four-entry ladder to `sample`; for grades whose canonical haircut exceeds 15% this raises the price (see [stage-02-inspection.md](stage-02-inspection.md)).
6. **The malting branch ignores the mixed grade (F30-06).** `logistics.ts:1821-1846` keys on `lot.grade`, so a malting lot stepped to `sample` can still receive the malting premium.

## How to fix

- Pick one authority: either charge `binMixingDockageCents` on the ticket from the same spread (`mixingDockageCents: binMixingDockageCents(...)` at `logistics.ts:1971-1981`), or delete the helper, the ticket field/line and the preview field, and document grade-stepping as the only mixing price.
- Use one provenance scope in both passes (origin structure at Night too, or an explicit physical bin id) and consume the persisted Night downgrade instead of stepping again at settlement (e.g. compare the stored grade with the spread-derived one and only apply the delta).
- Persist the mixing provenance on the received lot until settlement (a spread field stamped at haul completion) rather than re-deriving it from live mates.
- Make the ladder monotone by canonical discount (F30-01 fix) and gate the malting branch on the effective grade (F30-06 fix).

## Evidence

- Source symbols: `binGradeAfterMixing`, `binMixingDockageCents`, `settlementGradeAfterStorage`, `settledLotPriceCents`.
- Live-caller chain (grade path): `settle_elevator` (`logistics.ts:1411`) -> `binGradeAfterMixing` (`:1739`) -> `settledLotPriceCents` (`:1754`) -> `sellSpotLot` (`:1904`); Night: `createMarketSystem` -> `settlementGradeAfterStorage` (`market-system.ts:723`) -> persisted `grade` (`:748-757`).
- Dead path: single-pass reference scan of `src/**/*.ts` finds `binMixingDockageCents` only at its definition plus one comment; `mixingDockageCents` only at its interface/line-item declaration.
- No dispatcher probe was run; no runtime claim is made.
