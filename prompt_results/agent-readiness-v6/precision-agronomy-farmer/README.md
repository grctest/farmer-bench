# Precision-agronomy farmer — agent-readiness v6 audit (re-run against current source)

## Verdict

**Partially functional.** The information economy, soil-testing, imagery/VRI and intervention tools are exposed and wired into state; the advertised value-of-information payoff and the in-season strip-trial result are not. **Technical support:** partial (3 open findings: 1 High, 1 Medium, 1 Low). **Economic viability:** **Not verifiable** — no fixed-seed dispatcher run was authorized, so no claim that information spending changes yield, cash or NAV is made.

## Audit basis (recorded persona parameters)

- Source-only re-derivation from `src/` and `lat.md/` on 2026-11-28 (current HEAD `b22a8a34`).
- Seed: `3`; ruleset: `standard`; opening scenario: default crop farm; horizon: 365 days (`yearIndex 0`).
- No `bun test`, no full check chain, no live model provider. No minimal dispatcher probe (no explicit operator authorization). Runtime behavior **not re-probed**.
- Stage order: 1 Orientation → 2 Invest in information → 3 Ground truth → 4 Imagery/prescriptions → 5 Targeted intervention → 6 Experiments → 7 Sale/profit.

## Evidence classes

- **source-verified** — re-derived by direct reads of current source/symbols in this run.
- **committed-artifact** — dated repo artifact (`lat.md`, CHANGELOG, catalogs); not proof of today's runtime behavior.
- **runtime-probed** — none in this audit.
- **historical** — earlier audit folders, used only as leads.

## Stage summary

| Stage | Technical status | Key evidence class | Finding |
|---|---|---|---|
| 1. Orientation | Exposed, reachable; information freshness visible | source-verified | F08-02 (partial) |
| 2. Invest in information | Sensors/subscriptions/consultation/mail exposed and priced | source-verified | F08-02 |
| 3. Ground truth | Soil test → zones → prescription exposed; normal `fertilise_field` consumes persisted plan | source-verified | none |
| 4. Imagery and prescriptions | Imagery noise now sensor-aware (recent fix); VRI work orders need activation | source-verified | none |
| 5. Targeted intervention | Beneficials/wildlife/label gates live | source-verified | none |
| 6. Experiments | Trial records and CIs persist, but no result inside one season | source-verified | F08-01, F08-03 |
| 7. Sale and profit | Harvest/sale outlets live; information cost–yield link absent | source-verified | F08-02 |

## Findings (see `findings-and-fixes.md`)

- **F08-01 (High)** — 1-year strip trial yields no estimate within the 365-day horizon.
- **F08-02 (Medium)** — information products are advisory; no priced decision seam changes yield/NAV.
- **F08-03 (Low)** — no trial-result alert or actionable next-result deadline.

## Now-fixed / resolved since prior audit

- **Imagery freshness is now sensor-aware:** `src/farmbench/engine/imagery.ts#orderImagery` multiplies base noise by `weatherSensorMultiplier(...)` from installed sensors (commit `b22a8a34`). Source-verified.
- **Per-zone VRI and standard-ruleset zones** are recorded as closed by `lat.md/agent-readiness.md` (V3/V4 waves); committed-artifact.
- **No-delivery pollination settlement** and other cross-persona fixes are outside this persona's scope.

Full traces, evidence matrices and regression scenarios are in `stage-1-orientation.md` … `stage-7-sale-and-profit.md`, `findings-and-fixes.md` and `verification.md`.
