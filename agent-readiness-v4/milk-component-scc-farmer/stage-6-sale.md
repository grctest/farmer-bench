# Stage 6 — Sale (v4)

**Intended behavior (lat.md).** Raw milk becomes a gate-valid lot and settles component/SCC pricing once, with withdrawal gates on treated milkers and a dump (not a sale) when the load fails quality (`lat.md/marketing-channels.md`, `lat.md/compliance-trade.md`).

**Works now.** `collectLivestock` writes an **integer** kg lot (`Math.max(1, Math.round(stockUnits / LB_PER_KG))`, `src/farmbench/tools/livestock/registry-livestock.ts:842-848`), closing the v3 M1 invariant crash. The product id is normalized for the processor (`rawInputProductId`, `:662-673`). Collect blocks on withdrawal/per-cow gate/SCC/temperature through a single `milkAndBlock` call (`:687-783`) and books a ledger-neutral lot at catalog value (`:797-808`, `:816-829`). `sellLivestockProduct` applies the single settlement multiplier and spoilage haircut once (`registry-livestock-sales.ts:687-728`), rejects caller price marks, and reports fat/protein in its result (`:912-913`).

**Broken / missing.** The 400k SCC dump gate (`registry-livestock.ts:742`, `registry-livestock-sales.ts:507`) still preempts the calibrated 750k rejection (M5). The processor branch remains capital-gated at seed 1 (M9, source-verified only). Selling back a collect lot still requires an integer safe-integer quantity (`registry-livestock-sales.ts:343-351`), so an agent cannot reverse a fractional hand-entered collect.

**Exact fixes.** Unify the SCC thresholds (M5); expose `build_processing_line` as the enabling tool and lower/price dairy processing capital (M9); keep the kg mint integral and add a collect→sell round-trip regression.
