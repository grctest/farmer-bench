# Strictly crops-only farmer — agentic readiness audit

Narrow-strategy audit of FarmBench for an AI agent that plants, tends, harvests, stores and sells crops and never touches livestock, bees or orchards, over a 365-day season.

## Overall verdict

**Partially functional.**

- **Technical support:** The crop path is the most developed in the engine: work-order lifecycle (`engine/scheduler/work-orders.ts`), scheduler (`engine/scheduler/index.ts`), harvest/drying/storage (`engine/harvest.ts`, `engine/drying.ts`, `engine/storage-logistics.ts`), and catalog-derived settlement (`engine/market-sale-paths.ts#settledLotPriceCents`). `scheduleHaulBooking` is correctly a helper used by `sell_spot`, not a registered tool. No core-loop defect was proven in this bounded source pass, but the full proposal→activation→completion→settlement chain was not executed.
- **Economic viability:** **Not verifiable.** No fixed-seed crops-only margin exists (historically CRO-01); zoning/VRI still requires `realism_v1` (CRO-03). Runtime is **not re-probed**.

## Index

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | `stage-01-orientation.md` | Partially functional |
| 2 Acquisition | `stage-02-acquisition.md` | Partially functional |
| 3 Work orders | `stage-03-work-orders.md` | Partially functional |
| 4 Tending | `stage-04-tending.md` | Partially functional |
| 5 Harvest and storage | `stage-05-harvest-storage.md` | Partially functional |
| 6 Marketing | `stage-06-marketing.md` | Partially functional |
| 7 Profit | `stage-07-profit.md` | Not verifiable |

Findings: `findings-and-fixes.md`. Verification record: `verification.md`.

## Fixed evidence setup

Seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days. Runtime "not re-probed".
