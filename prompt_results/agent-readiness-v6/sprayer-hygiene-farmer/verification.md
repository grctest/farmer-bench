# Verification — sprayer-hygiene farmer

## What was verified

- Registry exposure and schema/alias parity for `manage_sprayer` and `spray_field` by
  reading `src/farmbench/tools/registry/sprayer-hygiene.ts`,
  `src/farmbench/tools/registry/field-work.ts`,
  `src/farmbench/tools/input-schema-fallbacks.ts:242`,
  `src/farmbench/tools/registry.ts:285`.
- Engine behaviour of `registerSprayer`, `cleanSprayer`, `disposeRinsate`,
  `notifyPollinators`, `inventoryPesticide`, `storageEfficacyFactor`,
  `contaminationFactor`, `recordContamination` by reading
  `src/farmbench/engine/sprayer-hygiene.ts` in full.
- Booking gate and label authority by reading
  `src/farmbench/tools/registry-work-orders.ts:1830-2176`,
  `src/farmbench/tools/work-order-label-checks.ts`,
  `src/farmbench/engine/application-constraints.ts:521-649,696-840`.
- Settlement/consumption paths by reading
  `src/farmbench/engine/crop-operations.ts:960-1318` and
  `src/farmbench/engine/agronomy-spray-efficacy.ts`.
- Caller search for `recordContamination|recordSprayResidue|sprayEfficacyMultiplier|pollinatorNoticeActive|contaminationFactor|sprayChangeoverRefusal|sprayResidueRefusal`
  (31 matches) and `uncleanOverride` (6 matches).

## What was NOT verified

- Runtime behaviour of any dispatcher path (not re-probed; no operator authorization).
- 365-day season outcome, profitability, and a second changeover/spray cycle.
- Night inspection lottery outcome magnitudes.
- Whether `storage.quantityL` is ever decremented elsewhere: no writer was found besides
  `registerSprayer`/`inventoryPesticide`; conclusions about H-36-2 rest on that search.

## rg queries used

- `recordContamination|recordSprayResidue|sprayEfficacyMultiplier|pollinatorNoticeActive|contaminationFactor|sprayChangeoverRefusal|sprayResidueRefusal`
- `uncleanOverride`
- `manage_sprayer|'spray_field'|spray_field:`

## Evidence summary

| Class | Count |
|---|---|
| source-verified | all findings (H-36-1, H-36-2, H-36-3, M-36-3, M-36-4, M-36-5, L-36-6) |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | notes only (open findings H-36-1, H-36-2, M-36-3 carried from the prompt) |

## Fixed setup

seed 42, current ruleset, opening scenario `standard diversified farm`, horizon 365 days,
runtime **not re-probed**.

## Enhancement pass

Re-verified against the current tree (source-verified only; runtime not
re-probed):

- `src/farmbench/engine/sprayer-hygiene.ts` in full: `PRODUCT_MODE`
  (`:18-29`), `registerSprayer` (`:192-226`), `recordSprayResidue`
  (`:229-250`), `changeoverReason` (`:276-289`), `recordContamination`
  (`:296-336`), `contaminationFactor` (`:343-357`), `cleanSprayer`
  (`:589-645`), `disposeRinsate` (`:699-772`), `notifyPollinators`
  (`:775-805`), `inventoryPesticide` (`:808-864`), `pollinatorNoticeActive`
  (`:867-883`), `sprayEfficacyMultiplier` (`:886-900`), `storageEfficacyFactor`
  (`:902-928`), `sprayerHygieneAlerts` (`:931-977`).
- `src/farmbench/engine/agronomy-spray-efficacy.ts` in full (read path omits
  the machine id); `src/farmbench/engine/crop-operations.ts:940-1034`
  (settlement passes `boundMachineId`, pollinator consumer `:1011-1021`).
- `src/farmbench/tools/registry-work-orders.ts:1970-2029` (inventory
  reservation from `state.inventory` only).
- `src/farmbench/tools/registry/sprayer-hygiene.ts:40-256` (action handler,
  register code mapping `:46-64`, status projection `:200-250`).
- Design docs read: `lat.md/compliance-trade.md#Sprayer hygiene and
  changeover` (`:91-105`).

What could not be re-verified: runtime behaviour of any dispatcher path, the
365-day season outcome and profitability, and the Night inspection lottery
magnitudes. Read/grep queries used: `storage:`, `quantityL` (record-size
limited), `sprayEfficacyForField`, `pollinatorNoticeActive`,
`notifyPollinators`, `storageEfficacyFactor`, `contaminationFactor`,
`boomSpills`, `registerSprayer`.

Evidence-class summary: 8 findings (7 original + 1 new), all
source-verified; 0 committed-artifact, 0 runtime-probed, 0 historical.
