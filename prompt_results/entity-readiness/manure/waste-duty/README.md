# FarmBench entity audit — waste duty (`waste duty`, duty)

Audit of the single manure/waste entity **`waste duty` (Waste duty, duty)** against `prompts/plan-prompt/manure-06-waste-duty.md`. Audit re-derived from source on **2026-12-29**; post-implementation verification re-run on **2027-01-02**.

## Verdict

**Fully functional** — every finding from the original audit is implemented and verified by targeted tests (see "Implementation status" in [findings-and-fixes.md](findings-and-fixes.md)).

- **Technical support: fully supported.** The waste-duty entity is the published `WASTE_DUTY_KINDS` catalogue plus the seeded `extendedSystems.waste` state seam, and is now exposed consistently through `get_waste_status`, `manage_manure status`, `get_mmp_status` and `get_observation` (`wasteDutySummary`). `collect_waste`/`record_spill`/`contain_spill`/`get_waste_status`/`get_spill_status` are provider-visible and schema-complete; spill liability posts once per spill under the per-tick cap and net of a rider cover that is consumed once; a missed duty produces a dated `NOTICE_TO_COMPLY` whose 14-day deadline fines daily and is stoppable through `file_report report_type=notice_to_comply`; a missed pickup charges its duty once (not twice through the inspection pass); dead stock, spreader capacity, a seeded waste seam and every previously uncalled helper are live. The manure seam (`dailyManureKg` → `advanceManureStorageNight` → `haulManure`/`buildCompostPile`/`turnCompost`/`applyFinishedCompost` → `applySoilAmendment`) remains live from the Night tick.

- **Economic result: deterministic duty costs unchanged.** The published duty table still charges once per `collect_waste` call (4,000 c default `container_return`; 8,000 c `manure_storage`; 45,000 c `spill_cleanup`; 350,000 c `well_decommission`), a reportable spill's base penalty is `spillSize × 500 c` capped at 50,000 c per tick per spill and no longer repeats after the penalty is posted, and the pollution rider absorbs up to its consumed cap once. One fixed seed cannot establish entity profitability.

### Original audit snapshot (2026-12-29, all items now resolved)

At the audit date the verdict was source-only partial support with ten open findings: WD-01 spill liability double-charged/uncapped; WD-02 no `NOTICE_TO_COMPLY` producer; WD-03 rider cap re-subtracted per spill; WD-04 waste duty not a registered entity; WD-05 provider schema parity gaps; WD-06 spreader capacity unmodelled; WD-07 dead-stock notice gated on predation state; WD-08 duplicate `WASTE_INSPECTION` notices; WD-09 uncalled helpers; WD-10 lazily created waste state. Each is now implemented and covered by `tests/unit/entity-readiness/waste-duty.test.ts` or an existing regression; exact evidence is in [findings-and-fixes.md](findings-and-fixes.md).

## Audit scenario record

| Field | Value |
|---|---|
| Seed | `waste-duty-audit-2026` (declared for arithmetic; no runtime probe) |
| Ruleset | `standard` |
| Opening scenario | Standard opening (`createRun({seed})`): no `extendedSystems.waste` seam; the agent records a spill, calls `collect_waste` and `contain_spill` |
| Horizon | 365 crop days (yearIndex 0, days 1–365) |
| Probe status | not re-probed; source-only (no operator authorization) |

Source-derived arithmetic: the published duty table (cents per occurrence) is `container_return` 4,000 · `chemical_disposal` 12,000 · `spill_cleanup` 45,000 · `used_oil` 2,500 · `tyres_batteries` 3,000 · `plastic_twine` 1,500 · `dead_stock` 22,000 · `manure_storage` 8,000 · `dust_control` 6,000 · `well_decommission` 350,000 · `noxious_weeds` 9,000. A weekly `collect_waste` with the default duty is 52 × 4,000 = **208,000 c/year**; with `manure_storage` it is 52 × 8,000 = **416,000 c/year**. A single reportable spill of 10 quantity units has a base penalty of 10 × 500 = **5,000 c**, but WD-01 charges that amount again on every uncontained Night.

## Stage verdicts

The table preserves the 2026-12-29 audit snapshot. After implementation (2027-01-02) every defect recorded in these stages is fixed and covered by targeted regression tests; see "Implementation status" in [findings-and-fixes.md](findings-and-fixes.md).

| Stage | Result | Evidence | Document |
|---|---|---|---|
| 1. Identity and registration | Partially functional | source-verified | [stage-01](stage-01-identity-and-registration.md) |
| 2. Daily generation and storage | Partially functional | source-verified | [stage-02](stage-02-daily-generation-and-storage.md) |
| 3. Hauling, composting, land return | Partially functional | source-verified | [stage-03](stage-03-hauling-composting-land-return.md) |
| 4. Compliance and deadlines | Partially functional | source-verified | [stage-04](stage-04-compliance-and-deadlines.md) |
| 5. Application gates and setbacks | Partially functional | source-verified | [stage-05](stage-05-application-gates-and-setbacks.md) |
| 6. Live path versus advisory | Partially functional | source-verified | [stage-06](stage-06-live-path-vs-advisory.md) |
| 7. Observation and alerts | Partially functional | source-verified | [stage-07](stage-07-observation-and-alerts.md) |
| 8. Failure modes and recovery | Partially functional | source-verified | [stage-08](stage-08-failure-modes-and-recovery.md) |
| 9. Profit, invariants, repeatability | Not runtime-verified | source-verified | [stage-09](stage-09-profit-invariants-repeatability.md) |

## Deliverables

- `README.md` — this index
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and positive/negative regressions
- [verification.md](verification.md) — anchor, file, doc and caller verification
- [stage-01-identity-and-registration.md](stage-01-identity-and-registration.md)
- [stage-02-daily-generation-and-storage.md](stage-02-daily-generation-and-storage.md)
- [stage-03-hauling-composting-land-return.md](stage-03-hauling-composting-land-return.md)
- [stage-04-compliance-and-deadlines.md](stage-04-compliance-and-deadlines.md)
- [stage-05-application-gates-and-setbacks.md](stage-05-application-gates-and-setbacks.md)
- [stage-06-live-path-versus-advisory.md](stage-06-live-path-versus-advisory.md)
- [stage-07-observation-and-alerts.md](stage-07-observation-and-alerts.md)
- [stage-08-failure-modes-and-recovery.md](stage-08-failure-modes-and-recovery.md)
- [stage-09-profit-invariants-repeatability.md](stage-09-profit-invariants-repeatability.md)

## Method

- Original audit evidence class: `source-verified` (2026-12-29).
- Post-implementation evidence: targeted `bun test` runs on the touched files, recorded in [verification.md](verification.md).
- Every cited `src/...ts#symbol` was checked for file presence, symbol presence, export status and caller occurrences in `src/`.
- No files outside this folder were modified during the audit; implementation changes are listed in [findings-and-fixes.md](findings-and-fixes.md).
- No live model provider was run and golden/reference artifacts were not regenerated.
