# Stage 5 — Quarantine (v4)

**Intended behavior (lat.md).** Suspect feed should be holdable, disposable and replaceable through a persisted, auditable action (`lat.md/nutrient-herd-detail`, `lat.md/compliance-trade.md`).

**Works now.** Nothing — this stage remains entirely missing. The current tool list has no `manage_feed_safety` or equivalent; `sample_lot` is the IP-contract sampling tool (`src/farmbench/tools/registry/markets-specialty.ts:414-459`) and returns `UNKNOWN_PROGRAMME` outside a specialty programme.

**Broken / missing (FH-6).** There is no `lot.quarantined`/`lot.hazardAssay` seam, no hold/dispose/replace action, and no way for refusal to change state or be audited. `manage_storage` has no inspection action either (FH-9).

**Exact fix.** Add `manage_feed_safety` with `sample`/`hold`/`dispose`/`replace` on a persisted lot hazard seam; refuse held lots in feed and sale paths, publish held ids in observation, and add `action:'inspect'` to `manage_storage`.
