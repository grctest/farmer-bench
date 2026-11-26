# Spray hand — FarmBench individual-entity readiness audit

One standalone audit of the `spray_hand` production specialty ("Crop-protection application") as **working capacity only**. Home life, housing, family and off-duty time are explicitly out of scope (prompt §5).

## Persona / evidence scope (fixed for every stage)

| Item | Value |
|---|---|
| Seed | `1` (fixed, recorded; no seed-1-profitability assumption) |
| Ruleset | `standard` (leaderboard default; `realism_v1` noted where a gate is realism-only) |
| Opening scenario | canonical standard opening (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`) |
| Horizon | 365 days × 4 phases; terminal at day 365 Night |
| Runtime | **not re-probed** — dispatcher probes not authorized; `bun test` / full check chain not run |
| Evidence classes used | `source-verified`, `committed-artifact`, `historical` (no `runtime-probed` claim anywhere) |

`sat search` and `lat locate` returned no results in this environment (semantic index unavailable); per prompt §2 grounding used direct reads of all non-test `lat.md/*.md` plus `README.md` and `CHANGELOG.md`. Prior `agent-readiness-v4/*spray*` folders were consulted **only** to preserve historical finding IDs and suggested probes; they establish no current status.

## Verdicts

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — the hire → specialty → exam → bind → dispatch → settle chain is live, but several advertised gates are caller-controlled or unwired |
| Economic viability | **Not verifiable** at role level by this audit — no authorized 365-day dispatcher run; published seed flags are whole-farm scripted results, not spray-hand persona profit |

## Seven-gate summary

| Gate | Result |
|---|---|
| Exposed | Pass (registry unique, provider-visible, schemas cover handler actions) — with schema-parity defect SH-15 |
| Reachable | Partial (SH-01, SH-02, SH-04, SH-05) |
| Executed | Partial (real scheduler/Night wiring; SH-03, SH-06) |
| Effective | Partial (real field/neighbour/ledger effects; SH-01, SH-07, SH-11) |
| Observable + recoverable | Partial (SH-08, SH-09, SH-14) |
| Settled + durable | Pass (ledger/invariants/tick persistence verified; REI helper unwired SH-10) |
| Repeatable + economical | Not verifiable (runtime not re-probed; role economics unmeasured) |

## Findings counts

Critical **1**, High **6**, Medium **7**, Low **2** (16 total). See `findings-and-fixes.md`.

| ID | Rank | Title |
|---|---|---|
| SH-01 | Critical | PHI/REI/plant-back/buffer block inputs are caller-controlled and absent by default |
| SH-02 | High | `hire_worker` grants both spray certifications for free |
| SH-03 | High | 7-day certification retry cooldown is computed but never enforced |
| SH-04 | High | `spray_hand` specialty is not required to bind a spray order; role is not hirable |
| SH-05 | High | Standing duties are care-task-only; `workerAvailable` ignores duty assignments |
| SH-06 | High | Spray window / wind / hive / neighbour conditions are priced warnings, not binding gates |
| SH-07 | High | Label table and live gate inputs are not agent-observable |
| SH-08 | Medium | `manage_workforce certify` drops exam cost / attempts / next-attempt-day data |
| SH-09 | Medium | PPE is generic; no spray-specific PPE requirement or pesticide-applicator labour filing |
| SH-10 | Medium | `reiEntryOutcome` / `REI_OVERRIDE_MODES` have no live caller |
| SH-11 | Medium | Uncalibrated sprayer wastes cash but does not change applied crop rate |
| SH-12 | Medium | `TASK_KIND_SPECS` has `spray_guard`, no spray task kind with a certification field |
| SH-13 | Medium | `strict` legality mode is unexpressible in the provider schema |
| SH-14 | Medium | `delegateWorkOrder` binds before qualification and queues with weak activation hints |
| SH-15 | Low | `spray_field` description contradicts the auto-binding handler and omits WPS |
| SH-16 | Low | `manage_workforce` cannot hire; hiring lives on a different tool |

## Stage documents

1. `stage-1-identity-role-reachability.md`
2. `stage-2-conditions-and-assignment.md`
3. `stage-3-skill-certification-training.md`
4. `stage-4-scheduling-capacity-fatigue.md`
5. `stage-5-task-assignment-review-delegation.md`
6. `stage-6-payroll-morale-retention.md`
7. `stage-7-safety-ppe-health.md`
8. `stage-8-performance-coaching-autonomy.md`
9. `stage-9-label-phi-rei-plantback-buffer.md`
10. `stage-10-drift-neighbours-pollinators.md`
11. `stage-11-rinsate-changeover-calibration.md`
12. `stage-12-failure-modes.md`
13. `stage-13-economics-invariants-repeatability.md`

`findings-and-fixes.md` — ranked findings with exact file/symbol fixes and positive/negative regression scenarios.
`verification.md` — evidence ledger, claim labels, what was and was not probed, and reconciliation of the verdicts.
