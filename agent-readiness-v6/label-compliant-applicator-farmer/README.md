# Agent readiness v6 — label-compliant applicator farmer (prompt 84)

## Overall verdict

Partially functional.

### Technical support

The label gate is live on both the standard whole-field and `realism_v1` zoned spray paths: `get_crop_protection_label` publishes the engine label table, stage ladder and REI modes, and `createSprayWorkOrder` refuses on `PHI`/`REI`/`PLANT_BACK`/`BUFFER` before booking. But the blocking taxonomy is narrow (rate, annual-rate, wind, drift, pollinator, stage and RUP cuts stay advisory/priced), gate inputs are caller-supplied rather than observed, and the scouting/resistance gate is mode-of-action blind. No runtime probe was run.

### Economic viability

Not established for this persona. The committed reference (`docs/reference/scripted-year-baseline.json`) is profitable on seeds 2–3 and unprofitable on seed 1 under a bidirectional flag check; no label-clean-versus-ungated persona A/B exists. Source-only arithmetic cannot prove a profitable label-disciplined season.

## Scope

Prompt 84 stages 1–7: orientation, label table, gate checks, zone blocks, rejection taxonomy, consequences, profit/repeatability. Scope is limited to the label gate and its persisted consequences; pest-threshold strategy, sprayer cleaning and ticket writing are out of scope.

## Method and evidence labels

Read the full prompt, the current non-test `lat.md/` docs, root `README.md` and `CHANGELOG.md`, then the current `src/` implementation. Prior `agent-readiness-v3`/`v4` reports were consulted only as leads after current-source tracing. Evidence labels: **source-verified** (traced in current source), **committed-artifact** (existing repository artifact), **historical** (prior audit). No claim is **runtime-probed**; no tests, CLI commands, scripts, probes or providers were run. The A1–A16 consolidated remediation was treated as pending unless a fix was visible in source; several v4 findings are now visibly closed in source and are marked accordingly.

## Severity counts

| Severity | Open | Partially closed | Closed in source |
|---|---|---|---|
| Critical | 0 | 0 | 1 |
| High | 2 | 1 | 3 |
| Medium | 2 | 1 | 1 |
| Low | 0 | 0 | 1 |

## Stage documents

| Stage | File | Verdict | Top issue |
|---|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional | Gate inputs absent from observation |
| 2 Label table | [stage-2-label-table.md](stage-2-label-table.md) | Partially functional | No per-SKU completeness audit |
| 3 Gate checks | [stage-3-gate-checks.md](stage-3-gate-checks.md) | Partially functional | Narrow blocking set |
| 4 Zone blocks | [stage-4-zone-blocks.md](stage-4-zone-blocks.md) | Partially functional | Realism-only zone blocks; whole-field acres |
| 5 Rejection taxonomy | [stage-5-rejection-taxonomy.md](stage-5-rejection-taxonomy.md) | Partially functional | Advisory/priced cuts not refusal reasons |
| 6 Consequences | [stage-6-consequences.md](stage-6-consequences.md) | Partially functional | REI override now wired; standing damage unpriced |
| 7 Profit and repeatability | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) | Not verifiable | No persona A/B; seed 1 negative |

## Top open issues

- L-01 (High): `BLOCKING_LABEL_REASONS` is only `{PHI, REI, PLANT_BACK, BUFFER}`; stage/pollinator/wind/rate/annual-rate/RUP cuts never refuse a spray.
- L-02 (High): legal context (`distanceToSensitiveM`, `hoursSinceApplication`, `plantBackElapsedDays`) is caller-supplied and absent from observation.
- L-03 (Medium): zoned sprays resolve acres from `field.zones` before `field.managementZones`, so a realism zone id can book whole-field acres.
- L-04 (Medium): `sprayThresholdBlock` is mode-of-action blind even though `resistanceFactorAfterSpray` is now wired elsewhere.

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
