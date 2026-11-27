# Agent readiness v6 — conception-to-weaning farmer (prompt 90)

## Overall verdict

Partially functional.

### Technical support

The conception-to-neonatal chain is largely live: `manage_livestock action=breed` and `schedule_sync_protocol` mutate herds with seeded AI conception fees, `advanceReproductionNight` and `advanceHerdGestation` run at Night, assisted births bank a colostrum reserve, `give_colostrum` closes the window, and colostrum coverage now drives neonatal mortality with an observable alert. But natural service always settles (no seeded failure), dystocia stays calm without a caller-supplied sire weight, a bred purchase creates no parturition item, deficiency flags are caller-invented, and there is no wean tool, weaned-head state, product or NAV bucket. No runtime probe was run.

### Economic viability

Not established for this persona. The committed reference is profitable on seeds 2–3 and negative on seed 1; no calf-crop NAV bucket or managed-versus-neglected A/B exists.

## Scope

Prompt 90 stages 1–7: orientation, conception, gestation, calving, neonatal, weaning/sale gates, profit. Out of scope: index-based mate selection, embryo transfer, ration optimisation and price strategy except where a reproductive decision changes them.

## Method and evidence labels

Read the full prompt, current non-test `lat.md/`, root `README.md`/`CHANGELOG.md`, then current `src/`. Prior v3/v4 reports used only as leads after source tracing. Labels: **source-verified**, **committed-artifact**, **historical**; nothing **runtime-probed**. A1–A16 remediation treated as pending unless visible.

## Severity counts

| Severity | Open | Closed in source |
|---|---|---|
| Critical | 1 | 0 |
| High | 3 | 4 |
| Medium | 2 | 0 |

## Stage documents

| Stage | File | Verdict | Top issue |
|---|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional | Cohort/individual paging |
| 2 Conception | [stage-2-conception.md](stage-2-conception.md) | Partially functional | Natural service always settles |
| 3 Gestation | [stage-3-gestation.md](stage-3-gestation.md) | Partially functional | Deterministic gestation clock |
| 4 Calving | [stage-4-calving.md](stage-4-calving.md) | Partially functional | Dystocia needs sire weight |
| 5 Neonatal | [stage-5-neonatal.md](stage-5-neonatal.md) | Partially functional | Deficiency flags caller-invented |
| 6 Weaning and sale gates | [stage-6-weaning.md](stage-6-weaning.md) | Not functional | No wean tool/state/product |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable | No calf-crop NAV; seed 1 negative |

## Top open issues

- CW-01 (Critical): no `wean` tool, cohort seam, weaned-head product or calf-crop NAV bucket.
- CW-02 (High): natural service always settles; only AI uses seeded `conceptionProbability`.
- CW-03 (High): `dystociaAtCalving` returns calm when `sireBirthWeightKg` is undefined.
- CW-06 (High): no managed-versus-neglected calf-crop counterfactual; seed 1 negative.

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
