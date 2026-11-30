# Stage 5 — Timing

**Verdict:** Fully functional by source. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `field-work.ts#harvest_field:418`; `work-windows.ts#assessWorkWindow` | live gate | source-verified |
| Reachable | `soil.ts#isTrafficable:630`; `trafficOverride` explicit | priced override | source-verified |
| Executed | `registry-work-order-harvest.ts#createHarvestWorkOrder` | live caller | source-verified |
| Effective | `harvest-moisture.ts#estimateFieldHarvestMoisturePct/#moistureCoupledHarvestLossPct`; `workforce.ts#workerSkillFactor:1114` | persisted weather/operator truth | source-verified |
| Observable | `workWindowAlerts:221` | actionable | source-verified |
| Settled | one completion posting | source-verified |
| Repeatable | queued order revalidates at activation | source-verified |

## Complete trace

Work-window suitability, trafficability, forecast frost, calibrated dry-down/shatter, moisture-coupled loss and operator skill are consumed at completion from persisted state. Overrides are explicit and priced; stale timing cannot silently complete. No source-verified finding.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT`, `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/work-windows.ts#workWindowGateForOrder`. Historical stage analysis above is retained; no runtime probe was run.
