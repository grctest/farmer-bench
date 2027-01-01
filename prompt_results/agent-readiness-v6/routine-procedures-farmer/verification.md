# Verification

Static re-verification on **2026-12-29** against the current `src/` and
`lat.md/` tree. No runtime probe was run (no operator authorisation), and no
`bun test`, full check chain, or live model provider was invoked.

## Run parameters recorded for the evidence

| Field | Value |
|---|---|
| Seed | Not re-probed; illustrative `--seed 1` only |
| Ruleset | `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Livestock detail | `individual` default (standard `herd` also valid) |
| Opening scenario | `buildStartingState` (`src/farmbench/engine/scenario.ts`): `H-001` `layer` 60 head |
| Horizon | 365 days × 4 phases = 1,460 ticks |
| Runtime probe | Not run |

## Evidence classes

| Class | Used for |
|---|---|
| `source-verified` | all current-state claims in stages 1–7 and findings |
| `committed-artifact` | tests in `tests/unit/...` cited as existing coverage (not re-run) |
| `runtime-probed` | none |
| `historical` | prior report IDs RP-01/02/03 only |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Current owner / notes |
|---|---|---|---|---|
| `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` | yes | yes | yes | order 81 `manage_livestock` |
| `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestockHusbandry` | file yes | **not in this file** | — | moved to `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry` (exported, line 80) |
| `src/farmbench/tools/registry/workforce.ts#workforceToolEntries` | yes | yes | yes | `manage_workforce` |
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes | yes | sorted, duplicate names throw |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | uses `providerVisibleTools` |
| `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | yes | yes | yes | per-tool key table |
| `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema` | yes | yes | yes | `action` → `{type:'string'}` |
| `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | yes | snake→camel aliasing |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | yes | shared Ajv + arg policy |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes | line 961 |
| `src/farmbench/engine/routine-husbandry.ts#ROUTINE_PROCEDURES` | yes | yes | yes | six procedures |
| `src/farmbench/engine/routine-husbandry.ts#procedureAllowsSpecies` | yes | yes | yes | species authority |
| `src/farmbench/engine/routine-husbandry.ts#routineOperatorSkill` | yes | yes | yes | state-derived skill |
| `src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure` | yes | yes | yes | cash, RNG, record, health |
| `src/farmbench/engine/routine-husbandry.ts#MAX_PROCEDURES_PER_HERD` | yes | yes | yes | 20 |
| `src/farmbench/engine/routine-husbandry.ts#husbandryProcedureScore` | yes | yes | yes | score 0..1 |
| `src/farmbench/engine/routine-husbandry.ts#ROUTINE_SAFETY_CERTIFICATION` | yes | yes | yes | `livestock_safety` |
| `src/farmbench/core/rng.ts#RNG_STREAMS` | yes | yes | yes | includes `husbandry.routine` |
| `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES` | yes | yes | yes | `stockperson` minSkill 0.5 |
| `src/farmbench/engine/workforce.ts#setWorkerSpecialty` | yes | yes | yes | enforces floor |
| `src/farmbench/engine/workforce.ts#attemptCertification` | yes | yes | yes | 6,000 c seeded exam |
| `src/farmbench/engine/livestock-health.ts#recordTreatment` | yes | yes | yes | returns `TreatmentRecord` |
| `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed` | yes | yes | yes | withdrawal gate |
| `src/farmbench/engine/livestock-husbandry.ts#assessTreatmentPrecision` | yes | yes | yes | dose/route gate |
| `src/farmbench/engine/livestock-welfare.ts#welfareIndex` | yes | yes | yes | alias of `herdWelfare` at line 302 |
| `src/farmbench/engine/livestock-welfare.ts#procedureSaleMultiplier` | yes | yes | yes | 0.97..1.03 |
| `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents` | yes | yes | yes | shared helper |
| `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | yes | yes | yes | publishes `procedureMultiplier` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | line 5509 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | |
| `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState` | yes | yes | yes | procedure cap/ids |

## Behaviour checks actually performed (static)

- Confirmed the registry entry is unique and reaches the handler chain by
  following imports (`livestockToolEntries` → `manageLivestock` →
  `manageLivestockHusbandry` → `HUSBANDRY_ACTION_HANDLERS`).
- Confirmed `applyRoutineProcedure` posts only ledger-derived cash, uses
  published constants, draws on the named RNG stream, and appends a bounded
  record.
- Confirmed `checkLivestockSaleAllowed` reads the same `herd.treatments` list a
  complication writes.
- Searched for every `followUpDueDay` occurrence (only the declaration and the
  write) and every `procedureSaleMultiplier`/`procedureAdjustedSaleCents`
  call site (two live in `registry-livestock.ts`).
- Confirmed `MANAGE_LIVESTOCK_ACTIONS` and the `manage_livestock` description do
  not contain the five target action names.
- Confirmed `get_herd_status`'s returned object has no `procedures` field.
- Confirmed `get_welfare_report` and `get_observation` do publish the procedure
  score and aggregate counts.

## Not verified

- No dispatcher execution, no seed-1 365-day run, no economic measurement.
  All economics in stage 7 are source-derived arithmetic.
- No test command was run; committed tests are cited as `committed-artifact`
  only.

## Scope compliance

- No files under `src/`, `tests/`, catalogs, config, or `lat.md/` were modified.
- `prior/` and `probes/` did not exist in this report directory and were left
  untouched.
- Only the report files in this directory were rewritten.

## Post-remediation verification (2026-12-31)

The six open findings were implemented and verified with targeted commands (no
full suite, no whole-repo type check, no golden regeneration).

| Command | Result |
|---|---|
| `bun test tests/unit/agent-readiness-v6-routine-procedures.test.ts` | **14 pass, 0 fail**; covers RP-02..RP-07 positive and negative cases |
| `bun test tests/unit/agent-readiness-v6-conception-weaning.test.ts tests/unit/v6-livestock-physiology.test.ts` | **38 pass, 0 fail** |
| `bun test tests/unit/agent-readiness-v6-processing-auction-farmer.test.ts` | **11 pass, 0 fail** |
| `bun test tests/entity-ids.test.ts tests/unit/agent-readiness-v6-processing-auction-farmer.test.ts` | **19 pass, 0 fail** |
| `bun test tests/unit/husbandry-pen-cleaning.test.ts` | **1 pass** |
| `bun test tests/unit/w1-routine-skill.test.ts tests/unit/engine/animal-care-expansion.test.ts` | **4 pass, 5 fail** — pre-existing shared-tree schema rule rejects `skill` as an additional property on `manage_livestock`; the failing assertions pass `skill: 1`. Not part of these six findings; no routine procedure gate logic is affected. |
| `bunx biome check <touched files>` | No errors in the new test file or the six changed engine/registry files (warnings pre-existing). The shared tree still reports `assist/source/organizeImports` errors on `observe.ts` / `observe-alerts.ts` from unrelated import ordering. |
| `lat check` | 300 pre-existing broken links/anchors across unrelated `lat.md` files; the edited `lat.md/tool-plumbing.md:15` line is clean. |

### Post-remediation evidence notes

- `tests/unit/agent-readiness-v6-routine-procedures.test.ts` constructs a real
  seeded complication by looping seeds through `applyRoutineProcedure` (no
  hand-written records for the positive follow-up test), then checks
  `buildObservation(...).v6.procedure`, `get_herd_status`, `domainObservationAlerts`,
  the `follow_up` clearing call, and `assertStateInvariants`.
- RP-05 compares `cullQuoteForHerdState`, `auctionLotPricing`, and
  `send_to_processing` spent-hen payouts on the same herd with a clean versus
  complicated `tag_id` record; every branch moves in the same direction.
- RP-06 uses a hired, certified, high-skill worker with `employed: false`
  (returns `OPERATOR_NOT_QUALIFIED`, enabling tool `manage_workforce`) and the
  same worker employed (procedure succeeds).
- No runtime seed-1 365-day dispatcher run was performed; economic conclusions
  remain source-derived arithmetic.

