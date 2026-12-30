# Gate 10 — Repeatable and economical

## Verdict

**Partially functional; runtime reproducibility not verified.** The seed-addressed RNG, deterministic daily system, guarded sale/processing residual tests, and scheduler paths are deterministic in source. A second season is not reachable as a healthy beef enterprise without first overcoming F-01, and the economic result was not runtime-probed.

## Trace tuple

| Required element | Current evidence |
|---|---|
| Public tool/action and schema | The normal loop is `buy_livestock` → `manage_livestock`/`husbandry_task` chores → `rotate_pasture` → `schedule_health_programme`/`run_herd_diagnostic` → `get_herd_status` → `sell`/`send_to_processing`/`process_livestock` → `end_phase`/day and `end_season`; `get_run_config` exposes run provenance. |
| Registration / availability | Same live-herd and cash/skill predicates as earlier gates; repeat seeds are an external run configuration, not a tool argument. |
| Handler | `createLivestockSystem`, `advanceHerdForTick`, `buildStartingState`, `createRunner`/runner loop, `systemSeed`, and the Night finance close. |
| Engine mutation | Deterministic draws use seed+stream+year+day+phase coordinates; no wall-clock or nondeterministic source is read in the audited paths. The same persisted state produces the same sale gate/grade/ledger decision. |
| Scheduler / Night caller | The scheduling loop runs the same phases each day; Night handles gestation, disease, incidents, disposal, and finance. `resetColostrumForYear` is the only explicit year-boundary mutator in the audited nutrition path. |
| Persisted state | All audit-relevant state is in named serializable facets; `extendedSystems` has bounded settlement/incident keys; `movements` and `individuals` have bounded tables. |
| Observation / alert | `get_run_config`, get-status tools, and `get_herd_health_status` disclose the state; `buildObservation` is deterministic apart from explicit seed-driven neighbour/pest figures. |
| Recovery action | A second season can use the same paid actions; there is no auto-heal at year rollover. F-01 requires many days of growth before the herd returns to condition 3, so `economic viability` cannot be assumed from a clean purchase. |
| Buyer / disposal gate | Seeded sale/processing refusal tests depend on `seed`; the gate is deterministic for a fixed seed/state. |
| Ledger / NAV settlement | Ledger once keys are deterministic; `disposalCompoundingPreview` is read-only and matches the Night writer in a fixed state. F-02 can create a duplicate future charge if the care ring is exhausted. |
| Exact source symbols | `src/farmbench/engine/system-seed.ts#systemSeed`; `src/farmbench/engine/livestock.ts#createLivestockSystem`; `src/farmbench/engine/scenario.ts#buildStartingState`; `src/farmbench/engine/clock.ts#initialClock`; `src/farmbench/engine/scoring.ts#scoreFarmRun`; `src/farmbench/engine/state/invariants.ts` (bounded facets). |
| Evidence class | `source-verified` for determinism structure; no runtime probe for seeds 1/2/3, 730-day carry-over, or the `realism_v1` seam. |

## Repeatability and economic observations

- The first-season technical loop is complete enough to reach sale/processing and a terminal state, but an otherwise healthy 6-head beef purchase gets `conditionScore=1`, `clinicalSick=true`, and a `CLINICAL_SICK` refusal until roughly 385 kg live weight. The source-estimated grow-to-sale period is materially longer than the nominal 365-day plan, so the economic baseline is not viable without F-01's fix.
- A second season is structurally reachable (state facets persist and year indices roll), but no fixed-seed probe or 730-day replay was run. The 25% residual inconsistency in F-03 and the disposal-care-ring eviction in F-02 are the main durability risks across year boundaries.
- The support cost is modelled separately from the economic result: care-account debits and payroll/automation paths are on the ledger, while the audit's support assessment is limited to whether the public tools are present, deterministic, and safely gated. Both are reported separately in this audit.
- Fixed seeds `2` and `3` and the 730-day carry-over were not executed; no positive replay claim is made.
- Guard paths fail safely: an insufficient-cash care/cleanup/processing call returns `INSUFFICIENT_FUNDS` with the enabling financing tool and mutates nothing; a wrong-species `/` missing head call returns `VALIDATION_ERROR`/`PRECONDITION_FAILED` without a ledger post.
