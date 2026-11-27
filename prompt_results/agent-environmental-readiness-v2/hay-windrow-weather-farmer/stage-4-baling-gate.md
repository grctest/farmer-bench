# Stage 4 — Baling gate

**Verdict: Works.** Baling refuses wet hay, respects storage capacity, mints one provenance `hay` lot and caps combustion loss.

**Design intent.** `lat.md/crops.md#Forage enterprise` expects a real baling gate; the prompt lists exact sub-checks.

**Source-verified trace (S).**
- `engine/forage.ts#baleForage:651-...` (via `applyForageWorkOrderCompletion:948`): refuses `WET_BALING_COMBUSTION_RISK` when `windrow.moisturePct >= WET_BALING_SEVERE_MOISTURE_PCT` (`:665-667`, catalog alfalfa severe with fallback 22); salvage allowed only with `rainHits >= 2` or `qualityPct <= 60`, otherwise `PREREQUISITE` (`:668-672`); refuses unknown storage id and record cap (`:673-677`).
- Capacity: `occupiedKgFor(storageId)` sums persisted non-depleted lots and compares to `FORAGE_STORAGE_CAPACITY_KG`; on `STORAGE_FULL` returns `requiredKg`, `availableKg`, `nextStorage` / `enablingTool:'sell_forage'` and leaves the windrow intact with no cash/inventory move (`:731-765`).
- Provenance: `canonicalForageInventoryLotId` + `canonicalForageLotId` mint one row and one provenance record (`:780-787`); `productId = 'hay'` (or `silage` for corn_silage, `:787-788`); alfalfa gets a state-derived `harvestQualityOverlay` grade (`:794-806`); `qualityFactor` comes from `forageBaleQualityFactor` on persisted machine condition/completed fraction (`:620-648`), bounded [0.75,1] and never amplifying.
- Combustion risk is state-derived from safe-band ceiling and capped at 100% (`:766-779`).

**Runtime probe (R).** Capacity table, severe threshold fallback and 0.2 loss cap read from source; stateful baling not invoked (no `bun`).

**What works / gaps.** All four prompt sub-checks pass. Gap: `qualityPct` of a windrow *below* the safe band (over-dry) is not separately docked at baling; `moistureFactor` only discounts above-band hay (`:694-696`).

**Fix.** Add an over-dry (below band min) moisture factor in `baleForage` pricing (Low: `engine/forage.ts:694-696`).
