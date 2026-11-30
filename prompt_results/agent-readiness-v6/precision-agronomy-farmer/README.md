# Precision-agronomy farmer — agent-readiness v6 audit (re-run against current source)

## Verdict

**Overall verdict: Partially functional. Information purchases, soil testing, imagery/VRI and interventions are wired; the in-season strip-trial result and priced information payoff are not. Economic viability: not verifiable.** Evidence class: **source-verified** for current findings; **committed-artifact** for dated references; **runtime-probed: none**; **historical** only where a prior audit is named.

## Audit basis (recorded persona parameters)

- Source-only re-derivation from direct reads of `src/` and `lat.md/` at current HEAD `b170effb` (2026-11-28). The prior folder was authored at `b22a8a34`; source advanced through `2d7e676d8`, `54238115`, `9fe6429a`, `d2ebf4c0`, `b170effb`. Every finding below was re-opened against current source.
- Seed `3`; ruleset `standard`; opening `default crop farm`; horizon `365 days (yearIndex 0)`. Parameters recorded for evidence only; **no fixed-seed season was executed**.
- No `bun test`, full check chain, live model provider, or public-dispatcher probe (no operator authorization). Runtime behavior **not re-probed**.

## Evidence classes

- **source-verified** — re-derived by direct reads of current source symbols in this run.
- **committed-artifact** — dated repo artifacts (`lat.md`, CHANGELOG, catalogs); not proof of today's runtime behavior.
- **runtime-probed** — none in this audit.
- **historical** — earlier audit folders, used only as leads; every status re-derived.

## Stage summary

| Stage | Technical status | Key evidence class | Finding |
|---|---|---|---|
| 1. Orientation | Exposed/reachable; freshness visible, portfolio labelled descriptive | source-verified | F08-02 |
| 2. Invest in information | Sensors/subscriptions/consultation/mail exposed and priced | source-verified | F08-02 |
| 3. Ground truth | Soil test → zones → prescription; normal `fertilise_field` consumes plan | source-verified | none |
| 4. Imagery and prescriptions | Sensor-aware imagery; VRI work orders need activation | source-verified | none |
| 5. Targeted intervention | Beneficials/wildlife/label gates live | source-verified | none |
| 6. Experiments | Trials/CIs persist; no result inside one season, no pending alert | source-verified | F08-01, F08-03 |
| 7. Sale and profit | Harvest/sale outlets live; information cost–yield seam absent | source-verified | F08-01, F08-02 |

## Open findings (see `findings-and-fixes.md`)

- **F08-01 (High)** — a 1-year strip trial yields no estimate within the 365-day horizon.
- **F08-02 (Medium)** — information products are advisory-only; no priced decision seam changes yield/NAV.
- **F08-03 (Low)** — no trial-result alert or actionable next-result deadline.

## Now-fixed / resolved since prior audit (source-verified)

- **Imagery freshness is sensor-aware:** `src/farmbench/engine/imagery.ts#orderImagery:171` multiplies noise by `weatherSensorMultiplier` (committed at `b22a8a34`); still present at current HEAD.
- **Per-zone VRI / standard-ruleset management zones** recorded closed in `lat.md/agent-readiness.md` (committed-artifact); current source confirms `setVariableIrrigation`/`settleVariableIrrigation` are live.
- **No shadow `variable_rate_apply` registration** — one exported definition via `observability.ts`.

Full traces, evidence matrices and regression scenarios: `stage-1-orientation.md` … `stage-7-sale-and-profit.md`, `findings-and-fixes.md`, `verification.md`.

## Renewal (current source, 2026-11-30)

**Core gaps:** 3 open findings — F08-01 High; F08-02 Medium; F08-03 Low. Imagery/VRI drift resolved; F08-02 advisory half and stripTrialAlerts verified.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; stage verdicts above were renewed against current `src/`. Runtime behavior was not re-probed.
