# Prompt: The information-roi farmer

Audit report for `prompts/extra-prompts/information/09-information-roi-farmer.md`.
Re-derived from the current tree with fixed-seed (`--seed 1`) dispatcher probes on 2026-12-29.

## Verdict (post-implementation, 2026-12-30)

**Implemented and verified.** All nine findings (H1–H3, M1–M3, L1–L3) are
enforced in the current tree and covered by targeted tests and re-run seed-1
probes. The default zoned field now resolves its zone crop stand for scouting
and the spray gate; a paid `scout_field_visit` publishes the economic-threshold
decision while a free `scout_field` walk is pressure-only; a one-year strip
trial publishes an in-season variety winner that `get_crop_guide` advertises
and `plant_field` defaults to; the orientation surface exposes the information
slice, sensor enabling tool, information levers and pre-purchase trial pricing;
`get_trial_results` accepts its `fieldId` filter; and the duplicate information
aliases are gone. No finding remains open.

See the per-finding implementation table in
[findings-and-fixes.md](findings-and-fixes.md#implementation-status) and the
exact verification commands in [verification.md](verification.md).

**Limitation:** full 365-day dispatcher A/B seasons were not re-run (~10 s+ per
simulated day). Evidence is a fixed-seed short-window A/B (day 100–124),
targeted regression tests, re-run seed-1 probes and source-caller traces; the
committed seed-1 year-scale reference artifact was not regenerated.

### Original audit snapshot (2026-12-29)

**Mixed, leaning to pure cost on the default seed-1 configuration.** The four paid information tools are exposed and debit real cash, and on the whole-field path a paid scouting read does flip the spray gate from `ENABLING_TOOL_REQUIRED` to a completed spray work order. But on the default seed-1 field (two management zones) the scouting treatment and spray gate are bypassed because the stand lives in `field.zones[].cropStand` and `field.cropStand` is undefined; the free `scout_field` walk satisfies the same gate wherever it works; strip trials cannot produce a confident variety decision inside a 365-day season; and the committed seed-1 year-scale reference harvests zero crop lots.

See the settlement diff in [07-settlement-diff.md](07-settlement-diff.md) and the severity list in [findings-and-fixes.md](findings-and-fixes.md).

**Limitation:** full 365-day dispatcher A/B seasons were not re-run (~10 s+ per simulated day). Evidence is a fixed-seed short-window A/B (day 100–124), source-caller traces and the committed seed-1 reference artifact; see `verification.md`.

## Report contents

- [verification.md](verification.md) — evidence classes, probe inventory and the full-year limitation
- [01-orientation.md](01-orientation.md) — status view before any spend
- [02-descriptive-vs-real.md](02-descriptive-vs-real.md) — `get_value_of_information` vs the real purchase tools
- [03-purchase-exposures.md](03-purchase-exposures.md) — exposure, routing, real cash debits
- [04-information-output.md](04-information-output.md) — scouting observation and its consumers
- [05-trial-output.md](05-trial-output.md) — strip-trial estimate and the variety decision
- [06-decision-chain.md](06-decision-chain.md) — purchase → real action (seed-1 A/B)
- [07-settlement-diff.md](07-settlement-diff.md) — cash / NAV / lot diff (seed-1 A/B)
- [08-evidence-settlement.md](08-evidence-settlement.md) — does the A/B show observable ROI?
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact fixes

Probe scripts and raw outputs live under [`probes/`](probes/).

## Design docs read

- `README.md`
- `lat.md/tool-catalog.md#Info, compliance, and systems`
- `lat.md/precision-agronomy.md#Strip trials`
- `lat.md/information-programs.md#Sensors and subscriptions`

## Method

- **Fixed seed**: every probe uses `--seed 1` (`createRun({ seed: '1' })` or `runScriptedFarmYears('1', ...)`).
- **Public surface**: all purchases, scouting, spraying and settlement in the A/B go through the dispatcher (`invokeTool`) — no live model provider.
- **Evidence classes**: `runtime-probed (seed 1)` for observed dispatcher/engine results in `probes/*.out`; `source-verified` for symbol/caller traces in `src/farmbench/**`.
- **A/B arms**: `probes/probe-11-short-window-ab.seed1.ts` run twice (`baseline` and `paid`) over the day-100→124 decision window on `F-001` (whole-field path), differing only in the paid-information bundle and the decision it drives. `probe-10` separately records the default zoned-field bypass.
