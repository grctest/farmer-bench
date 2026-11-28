# Stage 8 — Settlement and evidence

**Committed artifact (committed-artifact).** None of the 12 seed-1 scenarios in `docs/reference/scripted-year-baseline.json` builds a processing line or sells a finished good; `src/farmbench/runner/scripted.ts` has no `build_processing_line`/`process_value_added_batch`/`sell_product` step. There is no committed in-date vs expired cash/inventory delta (finding F-02).

**Verified reality.** Published prices reach cash (`finishedGoodPriceCentsPerKg` → `sellSpotLot`), spoilage blocks before posting (`EXPIRED_PRODUCT` for batch spoilage), and caller prices are ignored. The mechanic is not cosmetic. The functional defects are the graded-spoilage code (F-01), the missing finished-lot shelf-life read (F-03), and the recently tightened dedup (F-04).

**Fix (F-02).** Add `value_added_sale`: install a line, process a raw lot, sell in date and assert the catalog-price cash delta; age a second lot past shelf life and assert `EXPIRED_PRODUCT` with zero cash and unchanged inventory.

Grounding: `lat.md/cli-and-operations.md` (reference year), `lat.md/scoring.md`, `lat.md/crops.md`.
