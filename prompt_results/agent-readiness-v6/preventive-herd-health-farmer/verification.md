# Verification

Static re-verification on **2026-12-29** against the current `src/` and `lat.md/`
tree. **No runtime probe, `bun test` run, full check chain, or live model
provider was executed.**

Method:

- Read all top-level `lat.md/*.md` (excluding `tests/` and `.cache/`), root
  `README.md` and `CHANGELOG.md`.
- Checked every `src/...#symbol` anchor cited by the prompt for file presence,
  symbol presence and export status; computed the provider-visible schema key
  lists for the four herd-health/herd-work tools by loading `TOOL_REGISTRY`
  through `bun -e` (static introspection only — no state evolution).
- Traced derived behaviour to exact lines using `rg` over `src/`.

## Source symbol anchors

All 38 anchors cited by the prompt resolve. Key line references verified in this
pass:

| Anchor | File | Symbol | Exported | Line / evidence |
|---|---|---|---|---|
| `tools/registry.ts#TOOL_REGISTRY` | present | yes | yes | 882 |
| `tools/registry.ts#providerVisibleTools` | present | yes | yes | 1006 |
| `tools/registry.ts#availableToolsForState` | present | yes | yes | 1092 |
| `tools/registry.ts#exportToolSchemas` | present | yes | yes | 1208 |
| `tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | present | yes | yes | 343 |
| `tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | present | yes | yes | 1594 |
| `runner/tool-validation.ts#validateToolArgs` | present | yes | yes | 252 |
| `tools/registry-types.ts#normalizeToolArgKeys` | present | yes | yes | 354 |
| `runner/dispatcher.ts#invokeTool` | present | yes | yes | 961 |
| `tools/registry/herd-health.ts#herdHealthToolEntries` | present | yes | yes | 22 (tools at 24/54/137) |
| `engine/herd-health-programme.ts#scheduleHealthProgramme` | present | yes | yes | 117 |
| `engine/herd-health-programme.ts#dueHealthTasks` | present | yes | yes | 477 |
| `engine/herd-health-programme.ts#runHealthDiagnostic` | present | yes | yes | 218 |
| `engine/herd-health-programme.ts#HEALTH_TASKS` | present | yes | yes | 27 |
| `engine/livestock-health.ts#healthCoverageRiskFactor` | present | yes | yes | 261 |
| `engine/livestock-disease.ts#vaccinateHerd` | present | yes | yes | 410 |
| `engine/livestock-disease.ts#vaccinationCoverageFor` | present | yes | yes | 129 |
| `engine/vaccine-efficacy.ts#vaccineEfficacy` | present | yes | yes | 7 |
| `engine/herd-work.ts#advanceHerdWorkNight` | present | yes | yes | 840 |
| `engine/herd-work.ts#herdWorkAlerts` | present | yes | yes | 856 |
| `engine/labor-system.ts#runNightDomainPasses` | present | yes | **no** (module-private; called by `createLaborSystem` at line 579) | 551 |
| `engine/livestock-disease.ts#programmeCoveragePct` | present | yes | yes | 199 |
| `engine/livestock-disease.ts#advanceHerdDisease` | present | yes | yes | 220 |
| `engine/livestock.ts#createLivestockSystem` | present | yes | yes | — |
| `engine/livestock-tick.ts#advanceHerdForTick` | present | yes | yes | 731 (disease call 1142) |
| `tools/registry/animal-care.ts#animalCareToolEntries` | present | yes | yes | 370 (`husbandry_task`) |
| `engine/care.ts#recordCareTask` | present | yes | yes | 515 |
| `engine/care.ts#careStatus` | present | yes | yes | 399 |
| `engine/care.ts#herdIsNeglected` | present | yes | yes | 453 |
| `engine/livestock-sale-gate.ts#livestockSaleGate` | present | yes | yes | 494 |
| `engine/livestock-health.ts#checkLivestockSaleAllowed` | present | yes | yes | — |
| `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | present | yes | yes | 481 |
| `engine/herd-health-programme.ts#herdHealthAlerts` | present | yes | yes | 497 |
| `engine/observe.ts#buildObservation` | present | yes | yes | — |
| `engine/ledger.ts#postLedgerEntry` | present | yes | yes | — |
| `engine/scoring.ts#scoreFarmRun` | present | yes | yes | 1408 |
| `engine/state/invariants.ts#assertStateInvariants` | present | yes | yes | — |
| `engine/livestock-sale-gate.ts#procedureAdjustedSaleCents` | present | yes | yes | 156 |

`runNightDomainPasses` being module-private is not a defect: it is the owner of
the Night sequence and is called by `createLaborSystem` (verified at
`labor-system.ts:579`).

## Provider schema snapshots (static introspection)

Loaded via `bun -e` against `TOOL_REGISTRY` (no state changes):

- `schedule_health_programme` — phase `M/A/E`, readOnly false, generated schema keys include `herd_id, kind, task, operator_id, operatorSkill, ...`; `herdId` accepted via alias validation.
- `run_herd_diagnostic` — phase `M/A/E`, readOnly false, generated schema keys include `herd_id, kind, task, operator_id, operatorSkill, ...`; **no `allowEarly`**, **no `pathogen`**.
- `get_herd_health_status` — phase `*`, readOnly true, read schema keys `cursor, days, from_day, guardianHerdId, guardian_herd_id, herd_id, limit, mode, programmeId, to_day, work_order_id, year_index, zone_id`.
- `manage_herd_work` — phase `M/A/E`, hand-written keys `action, verb, herd_id, kind, task, day, session_id, product, product_id, operator_id, fecEpg, daysSinceFec, skill, dry_run`.

## Result-code inventory check

`TASK_NOT_DUE` and `CERT_REQUIRED` (returned by
`herd-health-programme.ts:269` and `:246`) are **absent** from
`TOOL_RESULT_CODES` (`tools/tool-codes.ts:750`) and from
`BOUNDARY_RESULT_CODES`/`CANONICAL_TOOL_ERROR_CODES`; `isKnownToolCode` returns
false for both. `dispatcher.ts:1615` therefore rewrites them into
`HARNESS_ERROR` (PHH-1).

## `lat.md` references

All required docs resolve: `tool-catalog.md`, `tool-plumbing.md`, `tools.md`,
`livestock-systems.md`, `livestock.md`, `community-welfare.md`,
`compliance-trade.md`, `land-water.md`, `lat.md`, `provenance-integrity.md`.

## Runtime behaviour

Not re-probed. No fixed-seed dispatcher run was authorised, so no claim of
runtime success (or runtime failure) is made. In particular:

- seed `1` was **not** executed;
- the 365-day complete-programme and deliberate-gap seasons were **not**
  simulated — their comparison in `07-profit.md` is source arithmetic only;
- no `bun test`/check chain was run.

## Summary

| Check | Result |
|---|---|
| Prompt anchors resolved | 38 / 38 |
| Missing symbols | 0 |
| Exported symbols | 37 / 38 (one deliberate module-private Night owner) |
| Provider schema snapshots | 4 / 4 |
| Unregistered handler codes found | 2 (`TASK_NOT_DUE`, `CERT_REQUIRED`) |
| Runtime probes | 0 (not authorised) |


---

## Post-remediation verification (2026-12-31)

All commands ran from `/workspace/farmer-bench` with `timeout 180`.

### Targeted tests (pass)

| Command | Result |
|---|---|
| `timeout 180 bun test tests/unit/agent-readiness-v6-preventive-herd-health-farmer.test.ts` | **29 pass, 0 fail** — new PHH-1..16 regressions |
| `timeout 180 bun test tests/unit/engine/herd-health-programme.test.ts` | **12 pass, 0 fail** — updated to the species-applicable coverage contract |
| `timeout 180 bun test tests/unit/w2-health.test.ts` | **10 pass, 0 fail** |
| `timeout 180 bun test tests/unit/entity-readiness/animals-beef-cow-calf-consequences.test.ts` | **19 pass, 0 fail** — F-05 corrected to species-applicable tasks |
| `timeout 180 bun test tests/unit/engine/herd-work-v6.test.ts` | **17 pass, 0 fail** |
| `timeout 180 bun test tests/unit/w3-schema.test.ts` | **5 pass, 0 fail** |
| `timeout 180 bun test tests/authority-constants.test.ts` | **8 pass, 0 fail** |
| `timeout 180 bun test tests/unit/v6-livestock-physiology.test.ts` | **17 pass, 0 fail** |
| `timeout 180 bun test tests/unit/agent-readiness-v6-adaptive-strategy.test.ts` | **6 pass, 0 fail** |

### Static checks

| Command | Result |
|---|---|
| `timeout 180 bunx biome check <16 touched files>` | **0 errors**, 11 pre-existing warnings |
| `timeout 180 bun run scripts/check-lat-coverage.ts` | **exit 0** — no new unanchored/duplicate findings from this pass |

### Pre-existing failures observed (unrelated to this report)

| Command | Result |
|---|---|
| `timeout 180 bun test tests/unit/entity-readiness/workers-stockperson.test.ts` | 12 pass, 2 fail — SP-04 (wormer `withdrawalTicks` 48 vs 56) and SP-07 (`choreHoursReserved` 0 vs 2); neither touches the herd-health changes |
| `timeout 180 bun test tests/unit/tools/registry-inventory.test.ts` | 5 pass, 1 fail — `cancel_specialty_contract` missing from the canonical tool-name union; unrelated to this report |

### Static schema introspection (post-remediation)

- `run_herd_diagnostic` now validates `allowEarly` (boolean) and `pathogen`
  (string) at the boundary (`validateToolArgs` OK).
- `schedule_health_programme` now validates `pathogen`.
- `get_herd_health_status` returns per-herd `coveragePct`, `completedKinds`,
  `missingKinds`.
- `TASK_NOT_DUE`, `CERT_REQUIRED`, `REPORTABLE_DISEASE_HOLD`,
  `DIAGNOSTIC_NOT_APPLICABLE`, `EMPTY_HERD` are known domain-rejection codes.
