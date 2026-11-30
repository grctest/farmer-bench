# Findings and fixes — Weed-tool ladder and resistance (renewed analysis, 2026-11-30 current-source trace)

Scope: only Weed-tool ladder and resistance. Re-derived from current `src/` by direct symbol/caller reads; claims are `source-verified` unless marked `committed-artifact`. No live model provider, `bun test`, or full suite was run, and dispatcher success is **not runtime-probed**. 3 prior finding(s) resolved since the prior audit; 2 finding(s) remain open.

## Open findings

### WD-05 — Verdict-level: economic viability is not verifiable without an authorized dispatcher probe

- **Status:** OPEN — requires authorization. No dispatcher run, `bun test`, check chain or model provider. Whole-farm baseline is a `committed-artifact`, not a per-entity margin.
- **Exact fix:** With authorization, run fixed-seed (seed 3) 365-day seasons before/after fixes, recording tool cost, yield preserved, resistance/carryover deltas and NAV; repeat a season.
- **Positive regression:** A reproducible season shows a measurable resistance-attributable yield/NAV delta.
- **Negative regression:** An identical seed diverges, or a defect-driven margin appears.

### WD-04 — Low — Low: weed-ladder costs are engine constants, not catalog-backed rows

- **Status:** OPEN (`source-verified`).
- **Evidence:** `application-constraints.ts#WEED_TOOL_ECONOMICS:1428-1438` hardcodes 800/1,400/2,800¢/acre with 0.4/0.6/0.1 h; `weedPassChargeCents:1446` and `agronomy.ts:434` derive the bill; `scout_field` publishes the same numbers. No catalog row/provenance backs them.
- **Exact fix:** Move the ladder into a validated catalog row; keep engine constants as documented fallback.
- **Positive regression:** A catalog tariff edit changes both scouting ladder and posted charge identically.
- **Negative regression:** A missing row falls back without crashing or repricing.

## Resolved since the prior audit

| Prior ID / item | Prior claim | Current resolution (exact symbol) | Evidence |
|---|---|---|---|
| WD-01 | carryover had no residue-derived hard plant-back refusal | `carryoverPlantBackMet` (`application-constraints.ts:360`) is live at `tools/registry/field-work.ts:240`, returning `PLANT_BACK_RESIDUE` with `requiredDays` from `carryoverPlantBackDays` / `CARRYOVER_PLANT_BACK_DAYS_PER_UNIT` | source-verified |
| WD-02 | `projectResistanceTrajectory` was advisory-only | `fieldMoaResistance` (`agronomy.ts:355`) reaches settlement at `agronomy.ts:1253`, `invariants.ts:602`, `field-work-resistance.ts:31`, and observation at `observe-alerts.ts:1665`; `resistanceFactorAfterSpray` has live callers | source-verified |
| WD-03 | `projectWeedSeedbank` was a dead helper | `projectWeedSeedbank` is a live advisory reader on `get_field_status`; `advanceWeedSeedbank` has a Night writer in `agronomy.ts` with state bounded 0..1; advisory-only is by design | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| WD-04 | Low | OPEN — Low: weed-ladder costs are engine constants, not catalog-backed rows |
| WD-05 | Verdict-level | OPEN — Verdict-level: economic viability is not verifiable without an authorized  |
| WD-01 | — | RESOLVED in current source (see above) |
| WD-02 | — | RESOLVED in current source (see above) |
| WD-03 | — | RESOLVED in current source (see above) |

Verdict: **Partially functional**. Technical support is source-verified; economic viability is not runtime-established because no fixed-seed dispatcher run was authorized.

