# Stage 6 — Grain-only smoke damage (smoke and bees)

**Intent.** Confirm `recordBinEntry`'s `smoke_damaged` is grain-only with no honey equivalent.

**Source-verified correction.** `bin-entry.ts#recordBinEntry:270` looks up `state.inventory` by `lotId` with no product-category filter and stamps `grade:'smoke_damaged'` (`:338`) on any lot when the dust/fire risk exceeds the threshold (`:308-319`). Honey lots are inventory rows (`registry-apiary-harvest.ts:336-348`), so the label is inventory-generic, **not strictly grain-only** — though in practice the bin-entry tool is used on grain. Honey's real smoke consequence is a separate, stronger path: `smokeTaintPct` → `honeyGrade` downgrade to C/processing (stage 4), not the `smoke_damaged` grade label.

**Verdict:** the older "no honey equivalent" framing is stale; honey has a graded taint path. No code fix required, but `grade-discounts.ts:43` keeps `smoke_damaged:0.35` while honey uses the A/B/C/processing multiplier table — an agent should not expect the bin grade on honey lots.
