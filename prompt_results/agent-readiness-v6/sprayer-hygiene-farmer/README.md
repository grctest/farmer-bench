# Prompt: The sprayer-hygiene farmer

Re-derived audit of `prompts/scenario-prompts/36-sprayer-hygiene-farmer.md` on 2026-12-29 from the current `src/` and `lat.md/` tree.

The lens is one narrow slice: **a chemical-handling steward whose edge is clean equipment** — register sprayers, clean changeovers, dispose rinsate legally, notify pollinators, keep applications inside label rules — run through the public tool surface over a full 365-day season. Pest strategy, grain trading and livestock are out of scope except where a hygiene decision changes them.

## Verdict

**Partially functional** — the hygiene seam, the label gates and the drift/complaint chain are live in source, but the contamination-free program is avoidable and partly unenforced.

- **Technical support:** **Partially functional.** `manage_sprayer` (register/clean/rinsate/notify/inventory/status) is wired to the engine and mutates persisted state; `spray_field` runs the label gate, changeover refusal, contamination roll, residue write, PHI harvest dockage and drift complaints. However, the changeover gate is bypassable by omitting the sprayer, pollinator notice coverage accepts any apiary id, pesticide storage is unlinked to real inventory, and the documented residue-refusal outlet gate has no consumer.
- **Economic result:** **Not verifiable.** No fixed-seed 365-day dispatcher run was executed. The ledger paths (cleanout 4,000 c, rinsate 1,500 c + 25,000 c detection fine, storage purchase, inspection fines) are source-verified; whether the persona earns a profit over a real year is not probed. Generic reference profitability does not establish it.

## Evidence parameters

| Parameter | Value |
|---|---|
| Seed | none exercised — no dispatcher probe was run |
| Ruleset | `realism_v1` (default from `src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | canonical catalog opening (`src/farmbench/engine/scenario.ts#buildStartingState`); no scenario id executed |
| Horizon | 365 days (four-phase clock, 1,460 ticks); no 365-day run executed |

## Stage outcomes

| Stage | Outcome | Evidence |
|---|---|---|
| 1. Orientation | Fully functional (source) | status + field/stop/observation reads expose residue, contamination, REI/PHI, work windows |
| 2. Registration and loads | Partially functional | machine registration live; pesticide storage unlinked to inventory (`SH-02`) |
| 3. Changeover | Partially functional | cleanout + contamination + override live; gate bypassable (`SH-03`), violations leak on reject (`SH-06`) |
| 4. Rinsate | Fully functional (source) | legal/illegal disposal, fine, idempotency, cash gate all live |
| 5. Pollinators and storage | Not functional (compliance) | notice validity window live, but apiary identity unvalidated (`SH-01`) |
| 6. Label gates | Partially functional | label table, blocking taxonomy, PHI/REI, zoned gates, harvest dockage live; residue refusal dead (`SH-04`) |
| 7. Standing | Fully functional (source) | drift deposition → complaint → standing → fine chain live and idempotent |
| 8. Profit | Not verifiable | technical plumbing complete on paper; no seeded 365-day persona run |

## Severity summary

| ID | Severity | Finding |
|---|---|---|
| SH-01 | High | Pollinator notice coverage is invented — `apiaryId` is never validated |
| SH-02 | High | Stored pesticide record is unlinked to inventory and caller-parametrised |
| SH-03 | High | Changeover gate is bypassed by omitting the sprayer / an unregistered sprayer |
| SH-04 | High | `sprayResidueRefusal` / `RESIDUE_REFUSAL` has zero callers — no outlet enforces it |
| SH-05 | Medium | Production efficacy reads the field roll-up, not per-machine contamination |
| SH-06 | Medium | Label violations persist when the spray booking is rejected downstream |
| SH-07 | Medium | `spray_field` drift gate uses regional weather, label checks use field weather |
| SH-08 | Medium | Boom-spill seam has no production caller or containment action |
| SH-09 | Medium | `manage_sprayer status` hides notice coverage / storage quantity |
| SH-10 | Low | `sprayChangeoverRefusal` exported but never called |
| SH-11 | Low | Provider schema drops `verb`; `legal` is untyped |
| SH-12 | Low | Hygiene invariant omits notices cap/uniqueness and per-machine bounds |
| SH-13 | Low | Duplicate registration reports `ALREADY_CONTAINED` |

## Report contents

- [verification.md](verification.md) — evidence classes, anchor table, method
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes and regression scenarios
- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-registration-and-loads.md](stage-2-registration-and-loads.md)
- [stage-3-changeover.md](stage-3-changeover.md)
- [stage-4-rinsate.md](stage-4-rinsate.md)
- [stage-5-pollinators-and-storage.md](stage-5-pollinators-and-storage.md)
- [stage-6-label-gates.md](stage-6-label-gates.md)
- [stage-7-standing.md](stage-7-standing.md)
- [stage-8-profit.md](stage-8-profit.md)

## Method

- Read-only audit. `src/`, tests, catalogs, config and `lat.md/` were not modified; `prior/` and `probes/` were not touched.
- Evidence classes used: `source-verified` (file/symbol inspected in the current tree), `historical` (prior-audit lead re-checked against source), `committed-artifact` (not used as proof of current behaviour). No `runtime-probed` claims were made.
- Every cited `src/...ts#symbol` was checked for file presence, symbol presence and callers.
- The source-derived impossibilities/claims below prove only static behaviour; they do not prove dispatcher success.
