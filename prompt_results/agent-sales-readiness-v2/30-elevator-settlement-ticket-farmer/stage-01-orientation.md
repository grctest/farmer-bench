# Stage 1 - Orientation

**Question:** are lot moisture, dockage and defect flags visible in observation before a haul is booked?

## What the design intends

`lat.md/marketing-channels.md` (`Elevator and freight`) describes the elevator as a priced receiving path with scale tickets, drying, moisture dockage, freight, queue time and per-buyer receiving capacity. `lat.md/events-markets.md` (`Markets and prices`) says every quote is state-derived and can be re-read by settlement, observation and tools. `lat.md/compliance-trade.md` (`Perception schemas and observation`) says observation exposes the gates that settlement enforces.

## What works (source-verified)

- `buildSalesObservationSlices` (`src/farmbench/engine/observe-views.ts:855-951`) projects each saleable lot with grade, moisture, wet-holding hours, mycotoxin risk, projected moisture after dry-down, the authoritative spot quote and its source, and a dockage preview.
- The dockage preview `elevatorDockagePreview` (`src/farmbench/engine/observe-views-slices.ts:281-331`) publishes `crackedGrainPct`, `binMixingDockagePct`, combined `dockagePct` and `inspectionRecommended`; `inspectionRecommended` is driven by the mycotoxin threshold, cracked share > 0.08 or a moisture spread > 2 points.
- `get_inventory` pages the raw inventory lots (`src/farmbench/tools/registry/observe.ts:417-441`), so every lot field (grade, moisture, harvest report) is readable even beyond the bounded sales slice.
- `quote_elevator_inspection` (`src/farmbench/tools/registry/logistics.ts:2242-2307`) is a read-only pre-sale quote of the seeded defect probability and expected hidden-defect dockage. It does not expose the seeded draw result, so it is an estimate, not an oracle.
- A `settle_elevator` opportunity appears in `visibleValidatedProfitOpportunities` only once a lot is in elevator storage, with `enablingTool: 'haul_load'` (`src/farmbench/engine/profit-opportunities.ts:329-337`, `:614-617`), and haul/settlement alerts are emitted (`src/farmbench/engine/observe-alerts.ts:2765-2790`).
- Storage-condition observation carries lot moisture and condition (`src/farmbench/engine/observe.ts:270-286`).

## What is broken or missing for an agent

### F30-04 / F30-12 / F30-16 - preview, crash and schema gaps (see findings)

1. **The bin-mixing preview mirrors a dead helper (F30-04).** `elevatorDockagePreview` advertises that its numbers mirror `binMixingDockageCents` (`observe-views-slices.ts:274-280`), but `binMixingDockageCents` (`src/farmbench/engine/elevator.ts:371-388`) has no caller anywhere in `src/`, and the live settlement path never charges a `bin_mixing_dockage` line. The preview therefore shows a dockage the ticket cannot charge; the real bin-mixing effect is the grade ladder step described in [stage-03-bin-mixing.md](stage-03-bin-mixing.md).
2. **Observation can throw on ornamental lots (F30-12, cross-cutting).** `buildSalesObservationSlices` calls `spotQuoteForLot(state, lot.id)` for every saleable lot (`observe-views.ts:902`) with `allowOrnamental` omitted. `spotQuoteForLot` throws for flower lots through `bushelOnlyLotBlock` (`src/farmbench/engine/markets.ts:852-870`; block at `src/farmbench/engine/market-sale-paths.ts:283-304`; flower identity at `src/farmbench/engine/flower-contract.ts:67-82`). `buildObservationTail` calls the slice builder without a catch (`observe-views.ts:4680`), so once a flower lot is in the first four saleable lots, `get_observation` returns a validation error for the rest of the run.
3. **Bounded visibility.** Only `SALES_SLICE_LIMIT = 4` lots are projected (`observe-views-slices.ts:36`; slice at `observe-views.ts:868-871`). A larger inventory is only visible through `get_inventory`; there is no "lot X is hidden" marker.
4. **Provider schema gaps (F30-16).** `quote_elevator_inspection` has no generated per-tool fallback entry, so the read-tool narrowing keeps only `lotId`/`lot_id` from the description; the handler's `quantityBu` (`logistics.ts:2256-2259`) is not expressible. `get_elevator_matrix`'s handler reads `bushels` (`logistics.ts:822-824`) but the provider schema keeps `quantityBu` and drops `bushels`.
5. **No observation pointer to the two elevator read tools.** `get_elevator_matrix` and `quote_elevator_inspection` are registered but no observation alert, deadline or opportunity names them as an enabling tool (they are discoverable only from the tool list).

## How to fix

- Make the preview authoritative or delete it: either pass `mixingDockageCents` into the settlement ticket from the same spread, or change `elevatorDockagePreview` to report the grade-ladder outcome (`binGradeAfterMixing`) instead of the dead dockage and rename `binMixingDockagePct` accordingly.
- Wrap the per-lot quote in a defensive branch (`spotQuoteForLot` with `allowOrnamental: true` for ornamental lots, or skip ornamental lots and point at `sell_direct_channel`), so one flower lot cannot take down the whole observation. Add a regression with a flower lot whose id sorts first.
- Add `quantityBu`/`quantity_bu` to the `quote_elevator_inspection` schema surface (or a hand-written schema) and `bushels` to `get_elevator_matrix`, matching the handler reads.
- Point the sales slice's `enablingTool` for elevator-relevant lots at `get_elevator_matrix` when a lot is at the elevator, so the ranked-buyer and receiving-capacity reads are discoverable.

## Evidence

- Source symbols: `buildSalesObservationSlices`, `elevatorDockagePreview`, `spotQuoteForLot`, `bushelOnlyLotBlock`, `buildObservationTail`, `quote_elevator_inspection`, `get_elevator_matrix`.
- Live-caller chain for the crash: `buildObservationTail` (`observe-views.ts:4680`) -> `buildSalesObservationSlices` (`:855`) -> `spotQuoteForLot` (`:902`) -> `bushelOnlyLotBlock` (`markets.ts:867-870`) -> throw.
- No dispatcher probe was run (batch rule); the crash is argued from the call chain, not observed at runtime.
