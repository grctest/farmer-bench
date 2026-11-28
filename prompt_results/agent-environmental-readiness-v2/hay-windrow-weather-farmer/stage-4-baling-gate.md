# Stage 4 — Baling gate

**Verdict: works.** Baling refuses wet hay, respects storage capacity, mints one provenance `hay` lot and caps combustion loss. **[source-verified]**

**Design intent.** `lat.md/crops.md#Forage enterprise` expects a real baling gate; the prompt lists exact sub-checks.

**Current source trace.**
- `forage.ts#baleForage:651+` (via `applyForageWorkOrderCompletion:948`): refuses `WET_BALING_COMBUSTION_RISK` when moisture ≥ `WET_BALING_SEVERE_MOISTURE_PCT` (catalog alfalfa severe, fallback 22); salvage only with `rainHits >= 2` or low quality; refuses unknown storage and record cap.
- Capacity: `occupiedKgFor(storageId)` sums persisted non-depleted lots against `FORAGE_STORAGE_CAPACITY_KG`; on `STORAGE_FULL` it returns `requiredKg`, `availableKg`, `nextStorage`/`enablingTool:'sell_forage'` and leaves the windrow intact with no cash/inventory move (~731-765).
- Provenance: canonical inventory + provenance lot ids mint one row and one provenance record; `productId = 'hay'` (or `silage` for corn silage); state-derived quality overlay and bounded [0.75,1] `qualityFactor` from persisted machine condition (~620-648); combustion risk state-derived and capped (~766-779). **[source-verified]**

**Runtime probe.** Capacity table, severe threshold fallback and 0.2 loss cap read from source; stateful baling not invoked (`bun` unavailable).

**What works / gaps.** All four prompt sub-checks pass. Gap: hay *below* the safe band (over-dry) is not docked — `moistureFactor = 1` when moisture ≤ safe max (~694-695). **[source-verified]**

**Fix (Low).** Add a below-band over-dry factor in `baleForage` pricing.
