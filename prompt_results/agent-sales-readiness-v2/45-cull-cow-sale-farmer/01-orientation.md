# Stage 1 - Orientation

Question: does `buildObservation` surface herd animals, cull eligibility and any cull price before a sale?

Docs read: `lat.md/tools.md` (Observations), `lat.md/livestock.md` (Herds, Herd detail and withdrawal chain), `lat.md/marketing-channels.md` (Direct channels), `lat.md/tool-catalog.md` (Field and animals).

## What the docs promise

`lat.md/tools.md#Observations` says the observation projects fields, herds, owner capability, work orders, alerts, deadlines, notices, postings and a bounded `opportunities` list, and that each herd record carries a typed detail projection (`HerdDetailView`) with health, feed, products, bedding, heat, welfare band, breeding state, calving due, withdrawal and capacity. `lat.md/livestock.md#Herds` adds that `get_herd_status` publishes care ages, neglect and reasons.

## What works (source-verified)

- `src/farmbench/engine/observe.ts#buildObservation` -> `src/farmbench/engine/observe-views.ts#projectHerdBlocks` publishes one record per herd with `id`, `speciesId`, `head`, `healthPct`, `avgWeightKg`, `breeding`, `welfare` (score/band/premium/components), `withdrawal`, `nutrition.conditionScore`, `capacityHead` and more.
- `src/farmbench/engine/observe-views.ts#herdDetailView` copies the same fields into the typed `HerdDetailView`; absent source fields stay absent.
- `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` registers `get_herd_status`, whose `detail: individual` branch calls `ensureIndividuals` and pages real per-animal rows (`animals`, `animalsTotal`, `animalsCursor`) - the only per-animal read.
- Withdrawal is visible: `herdDecisionProjection` (`src/farmbench/engine/observe-alerts.ts`) publishes withdrawal ticks, standstill days and a copper `saleGate`.
- `get_cull_quote` (`src/farmbench/tools/registry/quotes.ts#getCullQuote`) is a phase-`*` read-only quote tool, so a price can be asked for in any phase.

## What is broken or missing for an AI agent

1. **No cull price on the herd record.** Cull eligibility and price only appear in the `sales` projection's `culls` slice (`src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`, lines ~1554-1587), which:
   - lists only herds whose `cullClassForHerd` is non-`prime` (`.filter((entry) => entry.assessment.cullClass !== 'prime')`), so a healthy herd has no cull price at all;
   - is capped at `SALES_SLICE_LIMIT = 4` rows (`src/farmbench/engine/observe-views-slices.ts`);
   - can be deleted entirely by the 900-character budget (`SALES_SLICE_CHAR_BUDGET`) because `culls` is in `SALES_SLICE_PRUNE_ORDER` (15th);
   - reports `readQuoteCentsPerHead` that omits the catalog spent-hen floor, the procedure multiplier and the welfare multiplier that settlement applies (see Stage 3).
2. **No individual animals in the observation.** `HerdObservation` (`src/farmbench/engine/observe.ts`, line 1402) has no `individuals` field; an agent must know to call `get_herd_status` with `detail: individual` to pick an `animalIds` cull.
3. **The `sales` block can be absent entirely.** Probe P2 on the opening state: `get_observation` returned `salesKeys: []`, `culls: null`.
4. **The quote hint points at a different outlet than the observation.** The `culls` slice names `manage_livestock action:sell`, `get_cull_quote` names `cull_livestock`, and the `sell_cull` profit lever (`src/farmbench/engine/profit-opportunities.ts`, id `sell_cull`) names `send_to_processing`. Three surfaces, three tools.
5. `get_cull_quote` needs no herd at all; it accepts a `speciesId` alone and never reads the herd's weight/condition/class (see Stage 2/3), so even when an agent finds it, the orientation read can disagree with the animal in front of it.

## How to fix

- Add a `cullQuote` field to each herd record in `projectHerdBlocks`: `{ priceCentsPerHead, cullClass, monthsLate, basis: 'persisted-state', enablingTool }` built by one shared quote helper (see F1), for prime and cull classes alike.
- Keep the `culls` sales slice as a *prioritised* view: put `culls` earlier in `SALES_SLICE_PRUNE_ORDER` (before `auctions`/`customHire`), or exempt persona-critical slices from the 900-char budget.
- Pipe the quote through `ObservationBasis` (`src/farmbench/engine/observe.ts#ObservationBasis`) so an estimate is labelled and cannot be mistaken for a settlement input.
- Align all three hints on one outlet name.

## Evidence

- source-verified: `observe.ts#buildObservation`, `observe-views.ts#projectHerdBlocks`, `observe-views.ts#herdDetailView`, `observe-views.ts#buildSalesObservationSlices`, `observe-views-slices.ts#SALES_SLICE_LIMIT`/`SALES_SLICE_PRUNE_ORDER`, `foundation.ts#foundationToolEntries`, `quotes.ts#getCullQuote`, `profit-opportunities.ts` (`sell_cull`).
- runtime-probed (P2, seed 1): opening `get_observation` -> `salesKeys: []`, `culls: null`.
- runtime-probed (P1, seed 1, spent-hen patch): `sales.culls = [{ herdId: 'H-001', cullClass: 'spent_hen', monthsLate: 1, readQuoteCentsPerHead: 25, enablingTool: 'manage_livestock action:sell' }]`.
