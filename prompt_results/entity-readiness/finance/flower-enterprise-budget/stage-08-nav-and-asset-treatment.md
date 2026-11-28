# Stage 08 — NAV and asset treatment

Verify cooler/grading assets count once in NAV and reconcile to the enterprise result. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| NAV | scoring.ts `computeNav`/`computeDetailedNav`/`scoreFarmRun`/`terminalNavAssessment`, `navAssetTotalCents`/`navLiabilityTotalCents` | source-verified | live |
| Infrastructure kinds | infrastructure-assets.ts:134-145 has no flower cooler/grading kind | source-verified | absent |
| Registration basis | infrastructure-service.ts `infrastructureRegistrationCostCents` has no cooler basis | source-verified | absent |

## End-to-end trace

- **Exposed**: NAV read via scoring/observation
- **Reachable**: only generic structures priced
- **Executed**: registered infrastructure/assets counted once
- **Effective**: a flower cooler contributes nothing unless represented as a generic structure
- **Observable**: NAV buckets reported
- **Settled / durable**: no double count with resale proceeds
- **Repeatable**: stable

## Verdict

Partially functional. Finding: FBE-05 (Medium).
