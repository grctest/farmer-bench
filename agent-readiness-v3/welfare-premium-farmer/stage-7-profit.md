# Stage 7 — Profit (does a 365-day fixed-seed year reward welfare discipline?)

## Intended behavior (lat.md / README)

`lat.md/scoring.md#NAV and outcomes` says `scoreFarmRun` scores opening against terminal on a dual basis. `README.md` states the shipped 365-day reference result is reproducibility evidence, not a profitability claim. `lat.md/agent-readiness.md#Final remediation pass` records that only items requiring external economic data or a product decision remain open — profitability floors and fixed-cost/yield calibration prominent among them.

## What works now

- The full loop is **reachable end-to-end with seed 1**: buy a range herd, keep care ledgers, shear, sell wool at the welfare premium, and send animals to processing at careful vs poor transport, all through `createRun` -> `createSession` -> `invokeTool`. Both premium cash paths settle (stage 6). The clock advanced through reflection and day rollovers to day 4 in short probes with no invariant failure.
- Welfare discipline has a measurable cash effect at sale: seed-1 `sell_product wool` banked `netRevenueCents 1202` at multiplier 1.066 vs the 1130c book value, and careful processing paid 107406c vs 94770c for poor transport on identical head.
- Neglect is punished in kind: an unattended herd lost health and head count (95.5 -> 46 health, 60 -> 26 head over three days), dropping its welfare band and premium multiplier (80/1.034 -> 69/1.009). Recovering care stamps lifted the multiplier back to 1.016. So the reward/punish signal is real, not cosmetic.

## What is broken / missing now

- **The premium is too small to carry a 365-day year (WP-06, still-open).** The achievable ceiling is ~6.9% on livestock product revenue (`WELFARE_MAX_PREMIUM = 0.08` but max score 95, `livestock-welfare.ts:17-23,90-140`). The reference 365-day result remains unprofitable on all fixed seeds (`lat.md/validity-evidence.md#Baselines`; `lat.md/agent-readiness.md#Final remediation pass`), with no profitability floor. Fixed household draw, rent, payroll and feed costs swamp a few percent of livestock revenue. This is the same cross-persona open item recorded in `agent-readiness-v2/README.md`; it needs external economic data or a product decision, not a local patch.
- **The strategy's core money lever is partly disconnected from its documented actions (WP-01, WP-02).** Because moving to free-range housing does not raise welfare (stage 3) and ledger feeding does not sustain health (stage 2), the agent following the welfare playbook as documented will not reliably reach the top band across a full year; it must ALSO declare `housing:'range'` at purchase and separately call `manage_livestock action=feed` with inventory feed. These hidden prerequisites reduce the realized premium below the documented path.
- **Transport premium is inconsistently applied (WP-03).** The main processing sale path ignores journey hours, shrink and mortality, so the "transport gently" discipline is not fully rewarded in cash there.
- **No full-year welfare-driver exists.** The deterministic `scripted_farm_year` driver (`src/farmbench/runner/scripted.ts`) is a crop-and-layer script, not a welfare-premium strategy; the persona must be run by an agent or a bespoke script. The short probes here confirm the mechanics but do not constitute a published 365-day welfare-year result.

## Exact fixes

1. Close WP-01, WP-02 and WP-03 first so the documented welfare actions actually earn the top band; then re-run a fixed-seed 365-day welfare driver and publish its NAV alongside the reference.
2. Treat profitability floor / fixed-cost and yield calibration as a scoped product task (`lat.md/agent-readiness.md#Final remediation pass`): supply calibrated revenue/cost bands before asserting a profitable welfare year; do not hard-code an arbitrary premium to force profitability.
3. Add a welfare-specific lifecycle driver or persona scenario (`src/farmbench/runner/lifecycle-drivers.ts`, `personas.ts`) so the premium strategy has a reproducible regression path like the crop-and-layer script.
4. surface end-of-year premium contribution in the score card/observation so an agent can attribute profit to welfare discipline versus other revenue.
