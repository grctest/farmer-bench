# Stage 09 — NAV, write-down and scoring

Verify a single-authority write-down and correct NAV treatment. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed** (no dispatcher probe authorized).

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Aggregator | scoring.ts:557 `infrastructureAssetNavValueCents(state)`; :564,:626,:725 | source-verified | single live path |
| Pricer | scoring-nav-helpers.ts:35-48 condition x basis minus repairCost when failed | source-verified | live |
| Divergent pricer | infrastructure-service.ts:299-305 `infrastructureAssetNavCents` (failed -> condition 0) re-exported, uncalled | source-verified | gap |
| Spoilage | `FAILED_BIN_SPOILAGE_STEP=0.25` (:691) reaches the sale side for bin/silo | source-verified | live |

## End-to-end trace

- **Exposed**: NAV read via scoring/observation
- **Reachable**: n/a (derived)
- **Executed**: computeNav consumes persisted assets
- **Effective**: failed asset reduces NAV once; repair restores once
- **Observable**: NAV buckets reported
- **Settled / durable**: survives tick and year boundary
- **Repeatable**: no double count

## Verdict

Partially functional — single live aggregator, one dead divergent pricer. Finding: LANE-05 (Low, open).
