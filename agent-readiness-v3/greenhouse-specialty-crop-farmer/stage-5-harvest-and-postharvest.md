# Stage 5 — Harvest and postharvest

**Intended behavior (design).** `lat.md/crop-operations.md#Specialty post-harvest and protected cultivation` describes protected structures and post-harvest lines as capital enterprises with bounded effects: `buildPostharvestLine` buys a line, `processHarvestLot` charges labour/energy, trims loss, and upgrades the lot grade within daily capacity. `lat.md/crop-operations.md#Hauling and storage` and `lat.md/crop-operations.md#Quality grading` cover the inventory and grade plumbing.

## What works now

- **`harvest_field` — exposed and functional, including specialty lifters (G4 FIXED).** The activation fallback now accepts `kind:'specialist'` root-crop harvesters via `harvestImplementCoversCrop` (`src/farmbench/tools/registry-work-order-activation.ts:802-818`, used at `:626-633` and `:893`), so potato/sugar-beet harvest is not blocked by the header-only gate. Standard `harvest_field` settles through `applyCropWorkOrderCompletion` into graded inventory lots.
- **`build_postharvest_line` — exposed, reachable, functional, NAV-bearing.** [`src/farmbench/engine/postharvest.ts#buildPostharvestLine`] validates the profile and cash (`:113-121`), posts a balanced capital entry, appends a `structures` record at 50 % resale (`:157-167`), and records the line on `extendedSystems.postharvest` (`:168-171`). Probe: `OK {"lineId":"POST-0-1","costCents":1200000}`.
- **`processHarvestLot` now mints a sellable graded lot (G2 FIXED).** The current [`src/farmbench/engine/postharvest.ts#processHarvestLot`] no longer zeroes the source lot in place. It computes `keptKg`, builds a distinct `gradedLot` with `id: \`\${lot.id}-GRADED\``, `grade: profile.grade`, and `valueCents: processedValue` (`:228-236`), reduces the raw lot to its remaining quantity/value (`:237-241`), inserts both into inventory (`:242-247`), charges labour + utilities in a balanced posting (`:248-257`), and returns `lotId: gradedLot.id` (`:262`). **Seed-1 probe:** 1,000 kg potato lot → `OK {costCents:25000, premiumCents:17460}`; inventory became a 0 kg raw lot plus `{id:'LOT-PROBE-1-GRADED', quantity:970, grade:'A', valueCents:114460}`. The 18 % premium and 3 % trim loss are applied.
- **Capacity, loss, and energy are real.** Daily `capacityKgPerDay` is enforced via `processedKg[dayKey]` (`:197-207`), `CAPACITY_EXCEEDED` when exhausted; labour/energy costs derive from the profile (`:208-215`). Line profiles are in `POSTHARVEST_LINES` (`:14-59`).
- **Dual `[0,1]` quality clamps keep protected crops crash-free (G1 FIXED).** [`src/farmbench/engine/agronomy.ts:885`] clamps `physicalQualityRaw`; [`src/farmbench/engine/phenology.ts:448`] clamps quality samples. A protected stand survives nightly ticks.

## What is broken or missing now

- **`process_harvest_lot` does not surface the minted `lotId` (G17, NEW, MEDIUM).** The engine returns `lotId` (`postharvest.ts:262`), but the tool's success data at [`src/farmbench/tools/registry/crop-animal-expansion.ts:105-113`] contains only `{costCents, premiumCents}`. Probe: `PROC data {"costCents":25000,"premiumCents":17460}`. The agent must infer the deterministic id `${lotId}-GRADED` to sell the lot; nothing advertises it.
- **A single processed lot can exceed one direct channel's daily capacity (G18, NEW, LOW).** Probe: `sell_direct` on the 970 kg graded lot via `direct_csa` returned `CAPACITY_EXCEEDED {"requested":970,"remaining":600}`. The wash/pack line can process 4,000 kg/day but the direct channel caps at 600 kg/day; a full day's output requires multiple channels/days or the spot/elevator path.
- **No structured postharvest observation (G11).** There is no `postharvestAlerts` for unprocessed lots or exhausted daily capacity; the agent must call `get_postharvest_status` and inspect `processedKg` itself.
- **`lat.md` drift (G16).** `lat.md/crop-operations.md#Specialty post-harvest and protected cultivation` still states "Remaining gap: `processHarvestLot` still leaves a zero-quantity graded lot that no sale tool accepts" — now false. The parent agent owns `lat.md`.

## Exact fixes

1. **G17:** add `lotId: result.lotId` (and optionally `grade: result.gradedLot?.grade`) to the success `data` in `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` `process_harvest_lot` branch (`:105-113`), and optionally expose `quantityKg` so partial lots can be processed. Add a dispatcher-level test that processes then sells the returned `lotId`.
2. **G18:** surface per-channel remaining capacity in `get_postharvest_status` or `get_observation` and name the alternate `sell_spot`/`settle_elevator` path in the `CAPACITY_EXCEEDED` result data (`src/farmbench/tools/registry/market-channels.ts`).
3. **G11:** add `postharvestAlerts` as described in Stage 1.
4. Update the stale `lat.md/crop-operations.md` paragraph to reflect the graded-lot fix (documentation only).
