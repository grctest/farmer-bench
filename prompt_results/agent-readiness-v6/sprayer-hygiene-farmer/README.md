# Prompt: The sprayer-hygiene farmer

Re-derived audit of `prompts/scenario-prompts/36-sprayer-hygiene-farmer.md` on 2026-12-29, then remediated and re-verified on 2026-12-31 from the current `src/`, `lat.md/` and targeted test suite.

The lens is one narrow slice: **a chemical-handling steward whose edge is clean equipment** — register sprayers, clean changeovers, dispose rinsate legally, notify pollinators, keep applications inside label rules — run through the public tool surface over a full 365-day season. Pest strategy, grain trading and livestock are out of scope except where a hygiene decision changes them.

## Verdict

**Fully functional (technical support, source + targeted regression tests).** Every open finding `SH-01..SH-13` is implemented and verified with focused tests. The contaminated-equipment loop is now enforced end to end: changeover is checked at activation on the machine actually bound (`SPRAYER_REQUIRED` when none), pollinator notices require a live apiary, stored pesticide is linked to an owned inventory lot and consumed FEFO, severe residue refuses shared consumption/collateral outlets with `RESIDUE_REFUSAL`, production efficacy reads per-machine contamination, rejected bookings do not leak violations, and the boom-spill seam has a containment action. The drift gate already read field microclimate (`SH-07` verified fixed in source).

- **Technical support:** **Fully functional.** `manage_sprayer` dispatches register/clean/rinsate/notify/inventory/contain_spill/residue_test/status; `spray_field` runs label gates, changeover, contamination, residue write, PHI harvest dockage and drift complaints; the outlet gate chain enforces `RESIDUE_REFUSAL`.
- **Economic result:** **Not verifiable.** No fixed-seed 365-day dispatcher run was executed. The ledger paths (cleanout 4,000 c, rinsate 1,500 c + 25,000 c detection fine, storage purchase through inventory, inspection fines) are source- and test-verified; whether the persona earns a profit over a real year is not probed.

## Evidence parameters

| Parameter | Value |
|---|---|
| Seed | targeted unit/regression tests use named seeds; no 365-day dispatcher probe |
| Ruleset | `realism_v1` (default from `src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | canonical catalog opening (`src/farmbench/engine/scenario.ts#buildStartingState`) |
| Horizon | targeted unit/regression tests; no 365-day run executed |

## Current stage outcomes (post-remediation)

| Stage | Outcome | Evidence |
|---|---|---|
| 1. Orientation | Fully functional | status exposes notice identity/validity, storage quantity/year, boom spills; `SH-09` regression test |
| 2. Registration and loads | Fully functional | storage linked to owned inventory lot; `SH-02`, `SH-13` tests |
| 3. Changeover | Fully functional | activation resolves bound sprayer, auto-registers and refuses bypass; `SH-03`, `SH-10` tests |
| 4. Rinsate | Fully functional | legal/illegal disposal, fine, idempotency, cash gate unchanged and passing |
| 5. Pollinators and storage | Fully functional | live-apiary identity required for notify and every notice read; `SH-01` tests |
| 6. Label gates | Fully functional | shared outlet gate enforces `RESIDUE_REFUSAL`; per-machine efficacy; rejected booking rollback; `SH-04`, `SH-05`, `SH-06`, `SH-07` tests |
| 7. Standing | Fully functional | drift complaint chain live; boom spill has containment action; `SH-08` test |
| 8. Profit | Not verifiable | no seeded 365-day persona run; mechanics source- and test-verified |

## Current finding status

| ID | Severity | Finding | Status |
|---|---|---|---|
| SH-01 | High | Invented apiary notice coverage | Implemented and verified |
| SH-02 | High | Stored pesticide unlinked to inventory | Implemented and verified |
| SH-03 | High | Changeover gate bypassed by omitting sprayer | Implemented and verified |
| SH-04 | High | `RESIDUE_REFUSAL` had zero callers | Implemented and verified |
| SH-05 | Medium | Production efficacy read field roll-up | Implemented and verified |
| SH-06 | Medium | Rejected spray bookings leaked label violations | Implemented and verified |
| SH-07 | Medium | Drift gate weather authority mismatch | Verified already fixed in source |
| SH-08 | Medium | Boom-spill seam unwired | Implemented and verified |
| SH-09 | Medium | Status hid notice coverage / storage quantity | Implemented and verified |
| SH-10 | Low | `sprayChangeoverRefusal` dead | Implemented and verified |
| SH-11 | Low | Schema gaps (`verb`, `legal`) | Implemented and verified |
| SH-12 | Low | Hygiene invariant gaps | Implemented and verified |
| SH-13 | Low | Duplicate registration used `ALREADY_CONTAINED` | Implemented and verified |

## Report contents

- [verification.md](verification.md) — evidence classes, anchor table, commands and results
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings, exact fixes, regression scenarios and implementation status
- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-registration-and-loads.md](stage-2-registration-and-loads.md)
- [stage-3-changeover.md](stage-3-changeover.md)
- [stage-4-rinsate.md](stage-4-rinsate.md)
- [stage-5-pollinators-and-storage.md](stage-5-pollinators-and-storage.md)
- [stage-6-label-gates.md](stage-6-label-gates.md)
- [stage-7-standing.md](stage-7-standing.md)
- [stage-8-profit.md](stage-8-profit.md)

## Method

- Audit and remediation cross-checked every report claim against current source.
- Evidence classes used: `source-verified`, `runtime-probed` (targeted bun tests only), `historical`. No live model provider and no 365-day run were used.
- Fixes are at the engine/handler/schema/invariant root cause, with regression tests in `tests/unit/agent-readiness-v6-sprayer-hygiene-farmer.test.ts`.

---

## Pre-remediation snapshot (2026-12-29 audit)

The original audit verdict and stage tables are preserved here as historical evidence.

**Original verdict:** Partially functional — the hygiene seam, label gates and drift/complaint chain were live, but the contamination-free program was avoidable and partly unenforced.

| Stage (2026-12-29) | Outcome |
|---|---|
| 1. Orientation | Fully functional (source) |
| 2. Registration and loads | Partially functional |
| 3. Changeover | Partially functional |
| 4. Rinsate | Fully functional (source) |
| 5. Pollinators and storage | Not functional (compliance) |
| 6. Label gates | Partially functional |
| 7. Standing | Fully functional (source) |
| 8. Profit | Not verifiable |

All 13 findings (`SH-01..SH-13`) listed in the original severity table are retained in `findings-and-fixes.md`, where the added "Implementation status" section records the resolution of each.
