# Findings and fixes — honey farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

## Still open in current source

### HNY-01 — High — apiary-only economics unproven

**Finding (source-verified).** No fixed-seed apiary-only margin is published; the reference is a mixed crop-and-layer artifact unprofitable on seeds 1–3 (`README.md:3`). No dispatcher probe was run.

**Fix.** Add a seed-1 apiary-only driver with two harvest/sale cycles and a positive NAV assertion.

**Positive regression scenario (proposed).** two cycles end with balanced ledger and positive NAV.

**Negative regression scenario (proposed).** withdrawal-held honey produces zero cash at every channel.

### HNY-03 — Low — grade/standing lack dedicated apiary status aliases

**Finding (source-verified).** `manageBeesGrade`/`manageBeesStanding` (`registry-livestock-bees-actions.ts`) derive grade/standing from lot/buyer state; caller overrides are ignored and echoed via `ignoredArgs` (`registry-apiary-harvest.ts`, `registry-livestock-bees-actions.ts`), closing half the stale finding. There is still no dedicated `get_honey_grade`/`get_buyer_standing` tool in the apiary surface (grep found none), so discovery depends on `manage_bees`/`get_apiary_quality`.

**Fix.** Add `gradeSource: 'state'`, `ignoredArgs` and `standingAdjustedQuoteCents` to grade/standing results and surface them in `get_apiary_quality`.

**Positive regression scenario (proposed).** caller grade is ignored and result shows state grade.

**Negative regression scenario (proposed).** a suspended buyer is blocked before a quote (`BUYER_SUSPENDED`).

## Resolved since the prior audit

- **HNY-02 resolved** — extraction carries `mintsLot: false` and `enablingTool:'manage_bees action=harvest'` and is Evening-gated.

- **HNY-04 resolved** — `choreCapacityBound`/`maxColonies` published.

- **HNY-05 resolved** — `inspect_contracts` returns `settlementKind`.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement`, `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents`, `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY`, `src/farmbench/engine/bees.ts#WATER_HAUL_CENTS_PER_L`. Changed files: `src/farmbench/engine/bees.ts`, `src/farmbench/engine/apiary-quality.ts`, `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts`, `src/farmbench/engine/observe.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Persona profitability is not claimed where no fixed-seed persona driver exists.
