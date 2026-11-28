# The minimum-input flower farmer — agentic-readiness audit (v6 re-run)

Audit control: seed **1** (recorded, not executed); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No fixed-seed probe or live provider (no authorization) — runtime **not runtime-probed**. All evidence **source-verified**, **committed-artifact** or **historical**.

## Overall verdict

- **Technical support: Partially functional.** Cheap seed SKUs, direct seeding, transplant plugs (now available), flowering-stage cut windows, hand-cut settlement with `workerSkillFactor`, flower grade plus default Night decay, and `florist_direct` sale are present in source. Missing: per-cut hand-labour charge, explicit no-cooler mode, flower heat rule, and a cull outlet.
- **Economic viability: Not verifiable.** No fixed-seed run; a low-input-vs-high-input margin comparison cannot be computed from source alone. Note the source prices are provisional `estimate`/`low` (committed-artifact), so even a runtime result would not be calibrated.

## Premise correction (source-verified)

Flowers are implemented; the prompt's "no flower crop/unit/channel" premise is stale. `lat.md/flowers.md` is the design map, `CHANGELOG.md:7` records the addition.

## Severity counts — Critical 0, High 2, Medium 3, Low 0

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Cheap establishment | Partially functional | [stage-2-cheap-establishment.md](stage-2-cheap-establishment.md) |
| 3 No-spray / no-fert tending | Partially functional | [stage-3-no-spray-no-fert-tending.md](stage-3-no-spray-no-fert-tending.md) |
| 4 Hand cutting | Partially functional | [stage-4-hand-cutting.md](stage-4-hand-cutting.md) |
| 5 Lean grading | Partially functional | [stage-5-lean-grading.md](stage-5-lean-grading.md) |
| 6 Frugal holding | Partially functional | [stage-6-frugal-holding.md](stage-6-frugal-holding.md) |
| 7 Low-price direct sale and margin | Partially functional | [stage-7-low-price-direct-sale-and-margin.md](stage-7-low-price-direct-sale-and-margin.md) |
| 8 Profit and repeatability | Not verifiable | [stage-8-profit-and-repeatability.md](stage-8-profit-and-repeatability.md) |

## Top open issues

1. **AUD-01 (High):** prompt premise denies the implemented enterprise.
2. **MI-06 (High):** no cull outlet for low-grade bunches.
3. **MI-04 / MI-05 (Medium):** no per-cut hand-labour charge; no explicit no-cooler mode.

Now-fixed: **AUD-03** (`sell_direct` now calls `buyerStandingBlock`), **HI-04** (flowers in `TRANSPLANT_CROPS`).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
