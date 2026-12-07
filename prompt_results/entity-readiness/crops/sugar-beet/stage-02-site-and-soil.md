# Stage 02 - Site and soil: best and worst ground (sugar beet)

**Stage question:** Does sugar beet respond to deep, loose, stone-free, drained, trafficable soil versus shallow/compacted/stony/waterlogged ground, is pH/compaction/stone shown before committing (stones damage roots and raise tare), and is the 3-year rotation plus next-season plow real?

**Evidence class:** source-verified. Runtime: not re-probed.

## Seven gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | Soil/field reads. |
| Reachable | Pass | source-verified | Phase `'*'`. |
| Executed | Pass | source-verified | Agronomy advances soil. |
| Effective | Pass | source-verified | Multipliers reach yield/quality/tare. |
| Observable & recoverable | Pass | source-verified | Trafficability reason. |
| Settled & durable | Pass | source-verified | Soil persists. |
| Repeatable & economical | Partial | source-verified | No executed season. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Soil-class multiplier | `soil-grading.ts#soilClassYieldMultiplier` | source-verified | confirmed |
| pH factor | `soil.ts#phQualityFactor`; sugar beet in `soil-grading.ts:274,356` | source-verified | confirmed |
| Trafficability | `soil.ts#isTrafficable`, `#soilTrafficabilityReason` | source-verified | confirmed |
| Compaction priced | `soilGradingQualityFactor` reads `field.compaction`/`deepCompaction` | source-verified | confirmed |
| Stone damages roots / raises tare | `harvestQualityOverlay` sugar branch tare from water; stone load warning `registry-work-order-planting.ts:338-340`; stone sensitivity `stoneDockageSensitivityForCrop` | source-verified | confirmed |
| Rotation interval 3 | `crop-quality.ts:1645` `ROTATION_INTERVAL_YEARS.sugar_beet = 3` | source-verified | confirmed |
| Rotation enforced | warning + inoculum `registry-work-order-planting.ts:314-329`; priced `refinedRotationQualityFactor` | source-verified | confirmed |
| Pathogen pressure live | `crop-quality.ts#rotationPathogenPressure`; exposed `observability.ts:651` | source-verified | confirmed |
| Plow required next season | marker `field-history.ts:791` `sugar_beet_plow_due`; set at harvest `crop-completion-harvest.ts:230`; carried `scheduler/carry-over.ts:76` | source-verified | confirmed |

## End-to-end trace

1. **Tool** - `get_field_status` / `get_fields` / `get_soil_report`.
2. **Schema** - observe domain.
3. **Handler** - field rows.
4. **Engine mutation** - `agronomy.ts#createAgronomySystem` per-tick soil advance.
5. **Scheduler/Night** - trafficability gates work.
6. **Observation** - reason strings and stone warning.
7. **Ledger/NAV** - tillage/amendment costs; standing value.
8. **Invariants** - field seams.

## Source-verified specifics

- `ROTATION_PATHOGEN_HOST_GROUPS` has no `sugar_beet` entry, so sugar beet gets same-crop-only pressure (unlike potato's solanaceae group). This is consistent with the prompt's generic `rotationPathogenPressure` ask and is not a defect.
- Sugar-beet tare rises with soil water above 0.6 (`crop-quality.ts:339-345`), so wet ground is directly penalised at harvest.
- Stone load triggers a `stone_load:<n>:pick_before_lifting` warning for sugar beet.

## Gaps

- No probe of the trafficability gate or stone dockage in a live run.
- Rotation is priced free will, not a hard lock (matches design intent).
