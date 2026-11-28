# The high-input premium flower farmer — agentic-readiness audit (v6 re-run)

Audit control: seed **1** (recorded, not executed); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No probe or live provider (no authorization) — runtime **not runtime-probed**. Evidence **source-verified**, **committed-artifact** or **historical**.

## Overall verdict

- **Technical support: Partially functional.** Protected-culture, greenhouse-climate, irrigation/fertigation, scouting/beneficials, transplant establishment (now fixed), flowering-stage repeat cuts, flower grade with `GRADE_DISCOUNTS`, value-added lines, and `florist_direct` sale with standing/caller-price gates are present. Missing: flower-specific pollination seam, flower heat rule, cull outlet, and flower NAV bucket; no runtime replay.
- **Economic viability: Not verifiable.** Capital/energy/pollimation/cooling costs and premium revenue cannot be reconciled without a fixed-seed run; all flower catalog magnitudes are `estimate`/`low` (committed-artifact), so payback is unproven.

## Premise correction (source-verified)

Flowers are implemented; the prompt's "no flower crop grade/pollination/contract" premise is stale. `lat.md/flowers.md` is the design map; `CHANGELOG.md:7` records the addition.

## Severity counts — Critical 0, High 2, Medium 2, Low 0

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Transplants | Functional (source-only) | [stage-2-transplants.md](stage-2-transplants.md) |
| 3 Protection and climate | Partially functional | [stage-3-protection-and-climate.md](stage-3-protection-and-climate.md) |
| 4 Irrigation and fertility | Partially functional | [stage-4-irrigation-and-fertility.md](stage-4-irrigation-and-fertility.md) |
| 5 Bloom pollination | Partially functional | [stage-5-bloom-pollination.md](stage-5-bloom-pollination.md) |
| 6 Premium cutting and grading | Partially functional | [stage-6-premium-cutting-and-grading.md](stage-6-premium-cutting-and-grading.md) |
| 7 Cooling and florist contracts | Partially functional | [stage-7-cooling-and-florist-contracts.md](stage-7-cooling-and-florist-contracts.md) |
| 8 Profit and payback | Not verifiable | [stage-8-profit-and-payback.md](stage-8-profit-and-payback.md) |

## Top open issues

1. **AUD-01 (High):** prompt premise denies the implemented enterprise.
2. **HI-06 (High):** no cull outlet for lower-grade stems.
3. **HI-05 (Medium):** rented bloom hives affect yield only via generic factor; no flower pollination seam.

Now-fixed: **HI-04** (flower transplants live), **AUD-03** (`sell_direct` standing block live).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
