# Stage 8 — Settlement and evidence

Runtime probes show correct trust boundaries but a dead piglet product; the committed lens delta is a proxy.

**Runtime `[RP]` (seed 1).**
- `sell_product product='piglet', quantity=1` → `INVALID_SALE` / "no source species mapping".
- `sell_product product='beef-calf', quantity=1` → `INSUFFICIENT_INVENTORY` / available 0 (route live).
- `sell_product product='piglet', price=1` → `INVALID_SALE` / `field:'price'`.

**Committed artifact `[CA]`.** `docs/reference/scripted-year-baseline.json` → `lensCounterfactuals` has `46-calf-piglet-product-farmer`, seed `3`, `nav`, `deltaCents: 418333`, `pass:true`. The transform is `herdLens(... 'youngstock value', HEALTHY, WEAK, ['raised','unweaned'])` at `runner/lifecycle-drivers-environmental.ts:1335-1338`; it prices a herd-value proxy, not a piglet sale. It must not be read as proof that piglets settle.

**Bottom line.** `beef-calf` coverage is real; `piglet` coverage is catalog-deep but tool-dead. Fix stage 3 before claiming young-stock parity.
