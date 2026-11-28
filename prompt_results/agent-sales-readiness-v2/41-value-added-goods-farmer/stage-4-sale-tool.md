# Stage 4 — Sale tool

**Works (source-verified + runtime-probed).** `sell_product` is the public dispatcher tool (`src/farmbench/tools/registry/markets.ts:654+`) and calls the private `sellFinishedGoodLot` helper (`:111`, called at `:675`). The helper:

- resolves the engine price via `finishedGoodPriceCentsPerKg` (`:125`),
- checks inventory, lien release and processed-lot lineage (`:134-170`),
- enforces the spoilage/withdrawal gate (`:144-179`),
- posts cash through `sellSpotLot` (`:181-189`).

At seed 1 `sell_product` is present in the dispatcher tool list and `get_value_added_status` is reachable, so the path is exposed and state-backed.

**Broken / missing (finding F-01 part 2, LOW).** The prompt's literal `sellFinishedGoodLot` is a private helper, not a named tool; an agent using the public surface must call `sell_product`. This is a naming mismatch, not a functional gap.

**Fix.** Expose a named `sellFinishedGoodLot` alias or correct the prompt/documentation to `sell_product`; do not duplicate the sale logic.

Grounding: `lat.md/public-api.md`, `lat.md/tool-domains.md`, `lat.md/marketing-channels.md`.
