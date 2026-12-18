# Stage 3 — Application mechanics (`compost`)

Result: **partially functional** (engine mechanics fully source-live; provider schema gap F-02). Evidence
class: **source-verified**; runtime behavior **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | **FAIL (F-02)** | Exactly one registration, correct domain/phase, provider-visible — but generated `inputSchema` drops `fieldId`/`field_id` because the description never says "field"; a schema-driven provider cannot target a field. |
| Reachable | pass | Phase `M/A/E`, field_work domain, no enabling tool/prerequisite; cash or inventory suffices. |
| Executed | pass | Dispatcher validates/normalizes (`normalizeToolArgKeys` mirrors `field_id`), handler calls the real engine helper; no work order required (direct charge). |
| Effective | pass | Dated capped record stored; uptake ×1.04, water +0.08 and 18 kg/ha slow-release N reach crop/soil state via live agronomy callers. |
| Observable | pass | `get_amendment_status` returns records verbatim plus derived factors; expiry/over-apply alerts live. |
| Settled/durable | pass | Balanced ledger posting; cash recomputed from ledger; record persists across ticks/year. |
| Repeatable/economical | pass (mechanics) | Same-stamp repeat is idempotent (`costCents: 0`, unchanged state). Economics not evidenced (stage 8). |

## Complete trace

- **Public tool/action + exact schema:** `apply_soil_amendment` / `apply_soil_amendment`, domain
  `field_work`, order 24.95, phase `M/A/E`. Handler reads `fieldId`/`field_id`, `amendmentId`/`amendment_id`
  via `stringArgAny`; declared-but-unread groups (`soilMoistureMm`, `soilNSupplyLbAc`, `soilTempC`,
  `weatherRecord`) are echoed in `ignoredArgs`. **Schema defect F-02:** provider `inputSchema` (built by
  `registry.ts#fallbackInputSchema` → `#mutationToolArgKeys`) keeps only `action` + `amendment_id`;
  `fieldId`/`field_id` are filtered out because `argWords` finds no "field" token in the description/name/action.
- **Registration / availability:** `tools/registry/soil-amendments.ts#soilAmendmentToolEntries`; single
  entry; `TOOL_REGISTRY` frozen name index throws on duplicates; no `available`/`prerequisite` gate;
  `providerVisibleTools` includes it (not a placeholder). `REQUIRED_TOOL_ARGS` has no entry for it.
- **Handler:** `soilAmendmentToolEntries[0].invoke` → `isAmendmentId` → `applySoilAmendment(state, fieldId,
  amendmentId, state.clock)` (no `catalog`/`requireInventory` option from tool args).
- **Engine mutation (`engine/soil-amendments.ts#applySoilAmendment`):**
  1. resolve field; reject `UNKNOWN_FIELD`, `OUT_OF_WINDOW` (F-01), `UNKNOWN_PRODUCT`, `RECORD_CAP_EXCEEDED`.
  2. catalog price `catalogAmendmentPriceCentsPerAcre` (4,200¢/acre); `cashCostCents = max(1, round(acres×price)) + penalty`.
  3. idempotency: same `amendmentId` + `appliedYearIndex` + `appliedDay` → `{ok:true, state, costCents:0}`.
  4. over-application: `activeSameId >= 2` → `max(1, round(acres×900))` waste penalty.
  5. inventory: `consumeAmendmentInventory` (F-06) consumes `acre` lots of `compost` or falls back to cash.
  6. funds gate: `cashCents < cashRequiredCents` → `INSUFFICIENT_FUNDS` (unchanged state).
  7. `untilDay = min(730, day+365)`, `durationDays = 365`, `untilYearIndex = floor((endOrdinal-1)/365)`,
     record id `AM-<year>-<day>-<n>`.
  8. `postLedgerEntry`: `fertilizer` debit `costCents`; credit `cash` (full, no inventory) or `inventory`
     (book value) plus `cash` penalty. Balanced; `cashCents = accountBalanceCents(ledger,'cash')`.
- **Scheduler/Night caller:** none for the application itself (synchronous direct charge). Effects are
  consumed each tick by `engine/agronomy.ts#createAgronomySystem` (standard system, `engine/systems.ts#176`).
- **Persisted state / invariants:** `field.amendments` (≤6, valid id, appliedDay 1..365, untilDay≤730,
  `durationDays` non-negative integer) checked by `state/invariants-extra.ts` and
  `state/invariants-foundation.ts` via `state/invariants.ts#assertStateInvariants`.
- **Observation/alert:** `get_amendment_status` returns `records`, `uptakeFactor`, `waterFactor`,
  `nitrogenCreditKgHa`; `engine/observe-views.ts#soilAmendmentAlerts` (expiry ≤30 days, over-applied)
  feeds `buildObservation`.
- **Ledger/NAV settlement:** single posting; cash and fertilizer account updated once; no caller price;
  NAV reaches the effect through crop value and soil N in `scoring.ts#environmentalQualityBreakdown`.
- **Exact symbols:** `tools/registry/soil-amendments.ts#soilAmendmentToolEntries`;
  `engine/soil-amendments.ts#applySoilAmendment/#consumeAmendmentInventory/#amendmentDurationDays/#isActiveAmendment/#amendmentUptakeFactor/#amendmentWaterFactor/#amendmentNitrogenCredit`;
  `registry.ts#fallbackInputSchema/#mutationToolArgKeys/#REQUIRED_TOOL_ARGS`.

## Published numbers → live consumers (source-verified)

| Published value | Profile field | Live consumer | Effect |
|---|---|---|---|
| uptake ×1.04 | `AMENDMENT_PROFILES.compost.uptakeFactor` | `agronomy.ts#1844 amendmentUptakeFactor(field, clock)` | multiplies `physicalQualityRaw` before crop quality cap |
| water +0.08 | `waterHoldingUplift` | `agronomy.ts#2015 amendmentWaterFactor(field, clock)` | multiplies `waterQuality`, capped at 1 |
| N 18 kg/ha / 365 d | `nitrogenCreditKgHa`, `persistenceDays` | `crop-nutrients.ts#amendmentNitrogenCreditPerTick` → `agronomy.ts#1419/#1423 applyNutrientFlux` | adds 18/1460 kg/ha per tick inside the authored window, reaching persisted soil N before crop uptake |
| provenance | catalog row `provenance: estimate/low`, `notes` | loader + status | agent can see the estimate basis |

`crop-nutrients.ts#amendmentNitrogenCreditPerTick` uses `amendmentDurationDays` (full 365), so an
application late in the year keeps its entire N credit across the boundary (the prior shrink bug is
resolved). Generic nitrate loss (`soil.ts#nitrateLeachingKgHa`) and P/K runoff (`soil.ts#runoffForField`)
then act on soil pools — no amendment-specific bypass found.

**F-02** prevents calling this correctly from a schema-driven provider; fix and regressions in
[findings-and-fixes.md](findings-and-fixes.md).
