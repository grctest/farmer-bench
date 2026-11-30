# Findings and fixes — Crop protection SKUs (renewed analysis, 2026-11-30 current-source trace)

Scope: only Crop protection SKUs. Re-derived from current `src/` by direct symbol/caller reads; claims are `source-verified` unless marked `committed-artifact`. No live model provider, `bun test`, or full suite was run, and dispatcher success is **not runtime-probed**. 1 prior finding(s) resolved since the prior audit; 2 finding(s) remain open.

## Open findings

### F-02 — Medium — Medium — Strict-label mode is opt-in (Medium)

`strict`/`strictLabelMode` hard-blocks pollinator, max-rate, uncertified-RUP, high-wind, rainfast and inversion reasons before any chemical is consumed; `standard` prices pollinator/bee-hazard exposure and cuts efficacy while still booking the pass (registry/field-work.ts:218, handler :186). An agent that never passes `strict` can book a compliance-critical exposure at a price. **Evidence: source-verified.**
- **Fix.** Publish which label reasons are price-only versus hard-blocked in `get_field_status`, and consider defaulting compliance-critical reasons to hard-block.
- **Positive regression.** Agent sees the exact violation set and blocking mode before booking.
- **Negative regression.** No silent pricing of a compliance-critical violation in `standard`.

### F-03 — Low — Low — Economics not attributable (Low)

No source-only method isolates spray-SKU profit for seed 1001; the published reference is whole-farm and was not runtime-probed. **Evidence: source-verified.**
- **Fix.** Add a counterfactual probe artifact with a fixed seed and explicit SKU attribution.
- **Positive regression.** Probe reports spray-attributable margin.
- **Negative regression.** No generic reference profitability is presented as entity profitability.

## Resolved since the prior audit

| Prior ID / item | Prior claim | Current resolution (exact symbol) | Evidence |
|---|---|---|---|
| F-01 | prompt cited nonexistent `applySpray` | the live handlers are `applySprayWorkOrder` / `createSprayWorkOrder` and `resistanceFactorAfterSpray`; `carryoverPlantBackDays`/`carryoverPlantBackMet` (`application-constraints.ts`) and `SPRAY_DRIFT_RISK_TOLERANCE` (`community.ts`) are current | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| F-02 | Medium | OPEN — Medium — Strict-label mode is opt-in (Medium) |
| F-03 | Low | OPEN — Low — Economics not attributable (Low) |
| F-01 | — | RESOLVED in current source (see above) |

Verdict: **Partially functional**. Technical support is source-verified; economic viability is not runtime-established because no fixed-seed dispatcher run was authorized.

