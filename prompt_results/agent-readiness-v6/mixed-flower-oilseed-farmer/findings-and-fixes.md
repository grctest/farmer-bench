# Findings and fixes

## MX-1 (Medium) — No separate flower NAV line (prior MX-07)

- **Where:** `src/farmbench/engine/state/nav.ts#detailedNavSync`; `src/farmbench/engine/scoring.ts#scoreFarmRun`.
- **Why:** flower lots and stands are valued through the generic inventory and growing-crop buckets.
- **Effect:** the flower enterprise's contribution to NAV is not separable from the oilseed's.
- **Fix:** add an optional flower bucket (flower lots + flower stands) and surface it in the flower observation.
- **Positive regression:** a farm with flower lots shows a flower bucket equal to their value.
- **Negative regression:** oilseed inventory stays in the generic bucket.

## MX-2 (Medium) — No per-enterprise profit-allocation readout

- **Where:** `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget` (793).
- **Why:** the budget aggregates flower crops only; no tool reports oilseed contribution or a combined allocation.
- **Effect:** the agent cannot verify which enterprise earned its keep without manual ledger archaeology.
- **Fix:** extend the budget to a two-enterprise allocation keyed by crop family, or add an oilseed mirror.
- **Positive regression:** the readout lists flower and oilseed revenue/cost separately and sums to the ledger.
- **Negative regression:** a single-enterprise farm still gets its one row.

## MX-3 (Low) — Zoned flower lots share the `L-` prefix

- **Where:** `src/farmbench/engine/crop-zones.ts` (lot id at 1365); `src/farmbench/engine/crop-completion.ts` (1569).
- **Why:** whole-field flower lots are `FL-`, zoned flower lots are `L-<field>-<zone>-<crop>-Y<n>[-cutN]`, the same prefix as grain lots.
- **Effect:** no misrouting was found (`workOrderForLotId` slices and fails to match; lease attribution uses the field-id prefix), but prefix-based consumers could treat a zoned flower lot as grain later.
- **Fix:** use `FL-` for zoned flower lots too, or document that the crop id, not the prefix, is the authority.
- **Positive regression:** every flower lot starts with `FL-`.
- **Negative regression:** grain lot ids are unchanged.

## MX-4 (Low) — Stale AUD-02 note

- **Where:** `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` (1748-1749); `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES` (657, 666).
- **Why:** the prompt says the ornamental block lacks a heat rule; current source routes both flower ids and defines both entries.
- **Fix:** update the note.
- **Positive regression:** hot bloom days lower flower grade.
- **Negative regression:** neutral days do not.
