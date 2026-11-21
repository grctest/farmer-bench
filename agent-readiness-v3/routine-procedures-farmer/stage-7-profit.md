# Stage 7 — Profit

## Intended behavior (lat.md)

Prompt section 3: "does a fixed-seed 365-day year reward skilled, timely procedures and punish skipped or botched work through condition and sale access, or are procedures cosmetic?" `lat.md/scoring#NAV and outcomes` defines NAV as the source of truth; `lat.md/livestock-systems.md#Welfare and husbandry` prices welfare premiums; `lat.md/agent-readiness.md#Final remediation pass` says only profitability floors / fixed-cost calibration, perennial horizon and fish data remain open externally.

## What works now

- Fees, complications, records and health/welfare effects all settle into `FarmState`, `ledger`, `finance.cashCents` and `NAV` — nothing is a pure no-op (stages 3-6). A full 365-day dispatcher run with 20 procedures completed without an invariant crash (using calf purchases, not `adult: true`).
- `scoreFarmRun`/`snapshot` report a basis-tagged NAV (`src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/facade.ts#snapshot`); probe NAV numbers are reproducible from fixed seed 1.

## What is broken / missing now

- **Procedures are net-negative, not rewarded.** Two seed-1 365-day seasons (identical except for procedures every 3 days) ended at NAV **21,148,213** with procedures vs **21,178,013** without — exactly **-29,800 cents (-$298)**, the cumulative procedure fees. There was no sale-access or price benefit. A second feeding/watering variant showed the same pattern (-$132, the one affordable procedure). Procedures are cosmetic-to-costly rather than profitable discipline.
- **The record cap truncates the strategy.** 20 successes then 101 `RECORD_CAP_EXCEEDED` rejections mean a daily procedure discipline cannot persist all year (stage 3).
- **Condition gains do not reach cash.** Welfare's `healthPct*0.2` channel is too coarse for +1/+2 procedure deltas (stage 4); sale gates read treatments/quarantine, not procedure records. "Punish skipped or botched work" is not implemented at settlement.
- **Profitability floor is still open by design.** The reference driver loses roughly $50k on every seed; `docs/reference/scripted-year-baseline.json` is reproducibility evidence, not a profit claim (`lat.md/validity-evidence.md#Baselines`, `lat.md/agent-readiness.md#Post-v2 remediation pass`). Fixing this needs external economic data, not an arbitrary constant.
- **Herd survival is a prerequisite the procedure tree does not address.** Minimal probes lost all head to attrition without a full feeding/watering programme; with procedures costing per head, a dying herd shrinks the fee base. Feeding is out of scope here except as a downstream dependency.

## Exact fixes

1. Implement the stage-4 downstream wiring (procedure-compliance welfare channel + sale premium + discipline credit) so a documented, complication-free year of procedures produces a measurable cash/NAV premium over an otherwise identical skipped year.
2. Add a priced penalty for skipped/botched work: e.g. an unhandled dehorn/castrate on an eligible herd raises health/drag or blocks a premium sale band; a complication with an unresolved treatment blocks sale via `checkLivestockSaleAllowed` (stage 6).
3. Replace the 20-record hard cap with bounded rotation (stage 3) so the year-long discipline is expressible.
4. Only after 1-3 land, add a calibrated procedure ROI (cost vs premium/condition saved) sourced from external data; do not invent constants. Publish a seed-1 with-vs-without-procedures NAV regression that must be non-negative for the strategy.
5. Keep the cross-persona profitability-floor item (V3) external: it needs fixed-cost/yield calibration and cannot be closed inside this scenario.
