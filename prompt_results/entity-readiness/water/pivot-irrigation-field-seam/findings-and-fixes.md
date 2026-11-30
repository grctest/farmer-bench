# Findings and fixes — Pivot by water-right by field seam (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` only (2026-11-30). Open findings are **source-verified**; prior packs are **historical/committed-artifact**. No runtime provider, dispatcher probe, `bun test` or full suite was run. 1 finding(s) remain open; every previously-open finding now closed by current source is listed under **Resolved since the prior audit** with its exact closing symbol.

## Open findings (still present in current source)

## SF-04 — Verdict-level: economic viability is not verifiable without an authorized fixed-seed dispatcher probe

- **Status:** OPEN — requires authorization.
- **Evidence:** No dispatcher probe, `bun test`, check chain or model provider was run; the whole-farm baseline is a `committed-artifact`, not a per-seam margin. Source reads prove gate and settlement wiring but not a successful 365-day two-entity path.
- **Exact fix:** With authorization, run a fixed-seed (seed 3) 365-day dispatcher season exercising the pivot/right/field seam before and after fixes, recording NAV/cash/energy/yield deltas.
- **Positive regression:** A reproducible season shows the seam's energy and yield delta counted once.
- **Negative regression:** An identical seed diverges, or a guard bypass double-posts energy or NAV.

## Resolved since the prior audit

- **SF-01.** Closed by `typed feasibility codes + water-operations.ts#applyReplantFieldCompletion`; a failed pass now has a typed completion path.
- **SF-02.** Closed by `water-rights.ts#fieldSetbackDistancesFromFeatures + community.ts#waterSetbackGate`; setback distances have a live producer.
- **SF-03.** Closed by `water-rights.ts budget view on tools/registry/observability.ts#get_field_status`; the "no live caller" premise is stale; the budget view is live.

No source, test, catalog, config, prompt or `lat.md/` file was modified during this renewal.
