# Findings and fixes — Weed seedbank (renewed analysis, 2026-11-30 current-source trace)

Scope: only Weed seedbank. Re-derived from current `src/` by direct symbol/caller reads; claims are `source-verified` unless marked `committed-artifact`. No live model provider, `bun test`, or full suite was run, and dispatcher success is **not runtime-probed**. 2 prior finding(s) resolved since the prior audit; 2 finding(s) remain open.

## Open findings

### WD-05 — Verdict-level: economic viability is not verifiable without an authorized fixed-seed dispatcher probe

- **Status:** OPEN — requires authorization.
- **Evidence:** No dispatcher probe, `bun test`, check chain or model provider was run. The whole-farm scripted-year baseline is a `committed-artifact`, not a per-entity weed margin. Source reads establish dynamics, gates and charge authorities but not a 365-day season that pays.
- **Exact fix:** With authorization, run fixed-seed (seed 3) 365-day dispatcher seasons per weed entity, before and after fixes, recording tool cost, yield/grade preserved, seedbank/carryover/resistance deltas and NAV; repeat a season for persistence.
- **Positive regression:** A reproducible season shows a measurable weed-attributable yield/NAV delta and balanced postings.
- **Negative regression:** An identical seed diverges, or a dead projection/disallowed tool produces a defect-driven margin.

### WD-04 — Low — Low: weed-ladder costs are engine constants, not catalog-backed rows

- **Status:** OPEN (`source-verified`).
- **Evidence:** `engine/application-constraints.ts#WEED_TOOL_ECONOMICS:1428-1438` hardcodes 800/1,400/2,800¢/acre with 0.4/0.6/0.1 h; `weedPassChargeCents:1446-1451` and `agronomy.ts#weedCompletionCharges:434` derive the bill from it. `scout_field` publishes the same numbers. No catalog row/provenance backs them, so advice and settlement agree but the published price lacks catalog authority.
- **Exact fix:** Move the ladder into a validated catalog row read by both `weedToolEconomics` and `scout_field`, retaining engine constants as a documented fallback.
- **Positive regression:** A catalog tariff edit changes both scouting ladder and posted weed charge identically.
- **Negative regression:** A missing catalog row falls back to constants without crashing or repricing.

## Resolved since the prior audit

| Prior ID / item | Prior claim | Current resolution (exact symbol) | Evidence |
|---|---|---|---|
| WD-02 | `projectResistanceTrajectory` was advisory-only | `fieldMoaResistance` (`agronomy.ts:355`) reaches settlement at `agronomy.ts:1253`, `invariants.ts:602`, `field-work-resistance.ts:31`, and observation at `observe-alerts.ts:1665`; `resistanceFactorAfterSpray` has live callers | source-verified |
| WD-03 | `projectWeedSeedbank` was a dead helper | `projectWeedSeedbank` is a live advisory reader on `get_field_status`; `advanceWeedSeedbank` has a Night writer in `agronomy.ts` with state bounded 0..1; advisory-only is by design | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| WD-04 | Low | OPEN — Low: weed-ladder costs are engine constants, not catalog-backed rows |
| WD-05 | Verdict-level | OPEN — Verdict-level: economic viability is not verifiable without an authorized  |
| WD-02 | — | RESOLVED in current source (see above) |
| WD-03 | — | RESOLVED in current source (see above) |

Verdict: **Partially functional**. Technical support is source-verified; economic viability is not runtime-established because no fixed-seed dispatcher run was authorized.

