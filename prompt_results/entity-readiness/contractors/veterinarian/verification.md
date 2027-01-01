# Verification

Static re-verification on **2026-12-28** against the current `src/` and
`lat.md/` tree. No runtime probe, `bun test`, full check chain, or live model
provider was run. Evidence class for every check below is **source-verified**
unless stated otherwise.

## Fixed probe frame (recorded, not executed)

| Parameter | Value |
|---|---|
| Seed | `contractors-veterinarian` |
| Ruleset | `standard` |
| Opening scenario | `buildStartingState(loadCatalogBundle())` |
| Horizon | 365 days / 1,460 ticks |
| Clock | 4 phases/day (morning/afternoon/evening/night); interactive rounds 10/10/10; night 0 |

## Source symbol anchors

Identifier occurrences are raw `\bSYMBOL\b` matches across `src/`.

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/consultation.ts#SPECIALISTS` | yes | yes | yes | 14 |
| `src/farmbench/engine/consultation.ts#SPECIALIST_TOPICS` | yes | yes | yes | 5 |
| `src/farmbench/engine/consultation.ts#requestConsultation` | yes | yes | yes | 5 |
| `src/farmbench/engine/consultation.ts#advanceConsultationNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/consultation.ts#MAX_CONSULTS_PER_SPECIALIST` | yes | yes | yes | 7 |
| `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` | yes | yes | yes | 4 |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | 13 |
| `src/farmbench/engine/reputation.ts#COUNTERPARTY` | yes | yes | yes | 129 |
| `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` | yes | yes | yes | 3 |
| `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#callVetLivestock` | yes (imported) | yes (as handler ref) | no (handler ref only) | 3 total |
| `src/farmbench/engine/care.ts#CARE_TASK_SPECS` | yes | yes | yes | 16 |
| `src/farmbench/engine/livestock-nutrition.ts#assessCopperRisk` | yes | yes | yes | 10 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 9 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 43 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 517 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 27 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 32 |
| `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | yes | yes | yes | 2 |
| `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents` | yes | yes | yes | 4 |
| `src/farmbench/engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD` | yes | yes | yes | 19 |

Notes:

- `callVetLivestock` is defined and exported in
  `src/farmbench/engine/livestock/call-vet.ts:24`, imported at
  `registry-livestock-husbandry.ts:12`, and wired as
  `HUSBANDRY_ACTION_HANDLERS.call_vet` at line 1628. There is no second
  module-private implementation.
- `MANAGE_LIVESTOCK_ACTIONS` includes `call_vet`, `pregnancy_check`,
  `assist_birth` (see VETR-08 for the description/discoverability gap).

## Source files cited

- `src/farmbench/engine/consultation.ts`
- `src/farmbench/engine/livestock/call-vet.ts`
- `src/farmbench/engine/livestock-disease.ts`
- `src/farmbench/engine/livestock-husbandry.ts`
- `src/farmbench/engine/livestock-health.ts`
- `src/farmbench/engine/livestock-nutrition.ts`
- `src/farmbench/engine/livestock-sale-gate.ts`
- `src/farmbench/engine/livestock-constants.ts`
- `src/farmbench/engine/care.ts`
- `src/farmbench/engine/routine-husbandry.ts`
- `src/farmbench/engine/herd-health-programme.ts`
- `src/farmbench/engine/advanced-reproduction.ts`
- `src/farmbench/engine/reputation.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/finance-system.ts`
- `src/farmbench/engine/tick.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/state/invariants-extra.ts`
- `src/farmbench/engine/state/invariants-livestock.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry/consultation.ts`
- `src/farmbench/tools/registry/animal-care.ts`
- `src/farmbench/tools/registry/herd-health.ts`
- `src/farmbench/tools/registry/advanced-reproduction.ts`
- `src/farmbench/tools/registry/foundation.ts`
- `src/farmbench/tools/livestock/livestock.ts`
- `src/farmbench/tools/livestock/registry-livestock.ts`
- `src/farmbench/tools/livestock/registry-livestock-husbandry.ts`
- `src/farmbench/tools/tool-codes.ts`
- `src/farmbench/runner/dispatcher.ts`

## lat.md references consulted

- `lat.md/information-programs.md#Professional consultations`
- `lat.md/livestock.md`
- `lat.md/livestock-systems.md#Disease and health`
- `lat.md/livestock-systems.md#Nutrition and growth`
- `lat.md/livestock-systems.md#Routine procedures`
- `lat.md/livestock-systems.md#Preventive herd health`
- `lat.md/livestock-systems.md#Advanced reproduction`
- `lat.md/community-welfare.md#Animal care`
- `lat.md/community-welfare.md#Counterparty reputation`
- `lat.md/scheduler.md`
- `lat.md/simulation.md`
- `lat.md/finance.md`
- `lat.md/finance-night.md`
- `lat.md/tool-catalog.md`
- `lat.md/tool-domains.md`
- `lat.md/tool-plumbing.md`
- `lat.md/tools.md`
- `lat.md/lat.md` (index)
- root `README.md` and `CHANGELOG.md`

## Result-code inventory check (source-verified)

Scanning every `code: '<LITERAL>'` emitted by the vet-relevant engine and tool
files produced 42 unique literals. Excluding notice codes
(`CONSULT_REPLY_READY`, `CONSULTATION_CANCELLED`, `HEALTH_DIAGNOSTIC`), three
handler result codes are absent from `src/farmbench/tools/tool-codes.ts` and
`src/farmbench/core/errors.ts`:

- `REPORTABLE_DISEASE_HOLD` (`engine/livestock/call-vet.ts:56`)
- `CERT_REQUIRED` (`engine/herd-health-programme.ts:246`)
- `TASK_NOT_DUE` (`engine/herd-health-programme.ts:269`)

`src/farmbench/runner/dispatcher.ts:1615` rejects any code failing
`isKnownToolCode(result.code)` with a `HARNESS_ERROR` envelope and pushes a
harness fault. These are `VETR-01` and `VETR-02`.

## Source/test drift observed (not a runtime claim)

`tests/unit/entity-readiness/contractors-veterinarian.test.ts` (line ~214)
asserts `consultationAlerts(resolved)` has length 0 after a reply resolves.
Current `consultationAlerts` in `engine/consultation.ts:1605` emits a
`replyState: 'ready'` advice alert for every fresh resolved request (all
specialists), so that assertion no longer matches current source. This was not
changed by this audit (tests are read-only for the audit).

## Summary

- All 20 prompt anchors resolve; 0 missing files/symbols.
- 3 unregistered handler result codes found on vet guard paths (VETR-01/02).
- 8 findings total (2 High, 3 Medium, 3 Low).
- Runtime probes: none. No claim of runtime success or economic performance.

---

## Implementation verification (2026-12-31)

Runtime checks executed against the fixed tree (targeted only, no full suite):

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/contractors-veterinarian.test.ts` | **pass** — 20 pass, 0 fail, 95 expect() calls |
| `bun test tests/unit/engine/consultation.test.ts tests/unit/engine/consultation-budget-scope.test.ts` | **pass** — 19 pass, 0 fail |
| `bun test tests/unit/agent-readiness-v6-preventive-herd-health-farmer.test.ts` | **pass** — 29 pass, 0 fail |
| `bun test tests/unit/engine/advanced-reproduction.test.ts` | **pass** — 17 pass, 0 fail |
| `bun test tests/unit/engine/consultation-paid-readiness.test.ts` | **pass** — 6 pass, 0 fail |
| `bun test tests/unit/engine/people-animals-labour-livestock.test.ts` | **15 pass, 3 unrelated pre-existing failures** (`donate and file_complaint` → `NO_AUTHORITY`, `train_worker` → `CATALOG_REQUIRED`, Night-pass morale). The vet husbandry-task test in this file passes; the 3 failures are outside the veterinarian scope. |
| `bunx biome check --write <6 touched files>` | **pass** — 2 files formatted, 0 errors (9 pre-existing warnings in untouched regions) |
| `lat check` | **no new errors from edited files** — pre-existing repo-wide 301 errors (broken links/paragraph lengths elsewhere); none reference the edited `livestock-systems.md` Routine procedures paragraph or the test file. |

### Findings verified

- **VETR-01 / VETR-02:** `REPORTABLE_DISEASE_HOLD`, `CERT_REQUIRED` and
  `TASK_NOT_DUE` are present in both `TOOL_RESULT_CODES` and
  `DOMAIN_REJECTION_CODES`; dispatcher no longer emits `HARNESS_ERROR` for
  them (source check at `runner/dispatcher.ts` + the preventive-health test
  suite).
- **VETR-03:** `consultEnablingTool` maps every health suggestion; covered by
  the new `VETR-03` regression test and the consultation suites.
- **VETR-04:** `get_herd_status` includes `disease`; healthy herds omit it;
  active-disease alert names the scripted vet path.
- **VETR-05:** `husbandry_task action=vet` is documented as routine care and
  leaves persisted disease/quarantine intact.
- **VETR-06:** `isSyncProtocolId('cosynch') === true`; status publishes the
  alias.
- **VETR-07:** `manage_consultation status` publishes base `costCents=25000`
  and effective `feeCents=23750` at vet standing 100.
- **VETR-08:** `manage_livestock` actions include `call_vet`,
  `pregnancy_check`, `assist_birth`; `lat.md` documents the script fee and
  7-day validity.

### Environment notes

- `lat check` exits non-zero on pre-existing repository-wide issues unrelated
  to this report (301 errors); the edited section introduced none.
- The full `bun run check` chain was not run (prohibited long-running sweep).
- Golden/reference artifacts were not regenerated; no behavior change here
  alters their expected values.
