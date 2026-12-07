# Findings and fixes - 14 moisture-shrink-drying

Ranked. Counts: **Critical 0, High 0, Medium 2, Low 3**.

---

## F14-1 - `moistureDiscountCents` has no settlement caller

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/harvest.ts:300`; only caller
  `moistureSettlementPreview` (`harvest.ts:1031`) -> `observe-views.ts:819` and
  `tools/registry/logistics.ts:1863`.
- **Why it matters:** The documented per-point moisture discount never reduces
  cash; the agent may plan around a number that is purely informational. Actual
  wet-grain money comes from scale shrink, drying fees and the barley dock.
- **Exact fix:** Either route `moistureDiscountCents` into `sell_spot`'s price
  (once, beside shrink) or relabel it explicitly as a preview and remove it from
  any decision path. Do not keep a published discount that never settles.
- **Regression scenarios:**
  - Positive: a 20% moisture lot's preview discount is visible and, if wired,
    equals the cash reduction on the sale receipt.
  - Negative: a dry lot (<=15.5%) shows zero discount and pays full quote.

## F14-2 - `drydownMoisture` is display-only

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/harvest.ts:250`, called only at
  `harvest.ts:1036`.
- **Why it matters:** It is a projection, not a state writer; treating it as the
  lot's moisture would misprice shrink. The lot's real moisture is
  `settledHarvestMoisturePct` (`crop-completion-harvest.ts:1332`).
- **Exact fix:** Keep it preview-only but name it so (`projectedMoisturePct`
  already does in observation), and ensure no settlement reads it. Add a test
  asserting settlement reads `lot.moisturePct`.
- **Regression scenarios:**
  - Positive: projected moisture differs from lot moisture and the sale still
    uses the lot value.
  - Negative: no import of `drydownMoisture` exists in a settlement module.

## F14-3 - `settlementTicketForLot` is unreachable

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/elevator.ts:1034`
- **Why it matters:** The only lot-to-ticket builder (which would put shrink and
  drying on named lines) has no caller; ticket reconciliation is only reachable
  by hand-building the input.
- **Exact fix:** Wire it into the elevator/co-op scale-ticket handler
  (`tools/registry/community.ts:685-696`, `:1047-1058`) or delete it.
- **Regression scenarios:**
  - Positive: an elevator sale returns a ticket whose lines sum to the posted
    net.
  - Negative: a replay of the same ticket id does not double-post (idempotency
    via `elevatorSettlementTicketId`, `elevator.ts:1252`).

## F14-4 - Stale reference: `grainGradeAfterDrying` is not in `drying.ts`

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact location:** defined `src/farmbench/engine/crop-quality.ts:2756`,
  imported by `drying.ts:11`; re-consumed at `storage.ts:960`.
- **Why it matters:** Sends a reviewer to the wrong module.
- **Exact fix:** Update the prompt/lat citation to `crop-quality.ts#grainGradeAfterDrying`.
- **Regression scenarios:**
  - Positive: grep resolves the sole definition to crop-quality.ts.
  - Negative: no duplicate definition exists in drying.ts.

## F14-5 - `estimateDrying` hours ignore the configured dryer capacity

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/drying.ts:164-166`
  (`quantityBu / PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR`) vs
  `planDryerBatch` which uses `dryer.capacityBuPerHour` (`drying.ts:742-751`).
- **Why it matters:** The agent-visible estimate can report a different drying time
  than the batch that actually runs on a persisted dryer.
- **Exact fix:** Thread the configured capacity into `estimateDrying` (or have
  the tool display `planDryerBatch` hours) so the preview matches execution.
- **Regression scenarios:**
  - Positive: with a 250 bu/h dryer the estimate and plan report the same hours.
  - Negative: default capacity still reproduces the legacy estimate.
