# Findings and fixes

Re-derived on 2026-12-29 from the current tree plus a fixed-seed dispatcher probe
(seed `1`) for `prompts/testing_prompts/22-unreported-movement-farmer.md`.

## Overall

The movement, evasion and standstill mechanics hold: the T7 `unreported` escape
commits on HPAI poultry with a persisted marker, a one-time 25,000 c fine and an
exposed contacted flock; the standstill holds for all 30 nights; clear flags are
inert; an evading flock cannot be sold; a healthy poultry flock in a reported
control zone is refused by the sale gate; and an evasion forfeits the
depopulation indemnity (0 c vs 24,000 c clean control) and never mints a clean
certificate.

One high-severity result-code defect, one medium zone-persistence gap and three
low observability/taxonomy gaps remain.

## F1 — High: `CONTROL_ZONE_BLOCK` is an unregistered result code, so the dispatcher raises `HARNESS_ERROR`

**Problem.** Every sale outlet returns the authoritative gate's
`CONTROL_ZONE_BLOCK` code verbatim. The dispatcher's `isKnownToolCode` does not
know that code, so a normal in-zone refusal is rewritten into a harness fault
(`harness: true`), pushed onto `session.harnessErrors`, and the provider day ends
as `agent_failure` / `harness_error` — a non-rankable failure and a same-seed
retry trigger for a lawful rule refusal.

**Evidence (seed 1).**

- Healthy poultry H-002 inside the persisted HPAI zone:
  `manage_livestock action=sell` → `ok: false`, `code: "HARNESS_ERROR"`,
  `data: { tool: "manage_livestock", message: "tool manage_livestock returned unregistered result code CONTROL_ZONE_BLOCK", harness: true }`.
- `send_to_processing` on H-002 → the same `HARNESS_ERROR` for `send_to_processing`.
- The engine gate returns `CONTROL_ZONE_BLOCK` in both cases
  (`reason: "herd H-002 is a poultry flock in a reported HPAI control zone and premises distance cannot be resolved"`).
- `TOOL_RESULT_CODES` and `DOMAIN_REJECTION_CODES` in
  `src/farmbench/tools/tool-codes.ts` contain `STANDSTILL_BLOCK`,
  `QUARANTINE_BLOCK`, `WITHDRAWAL_*`, `CERTIFICATE_REQUIRED`,
  `IMMATURE_BATCH` and `ANIMAL_NOT_FOUND`, but not `CONTROL_ZONE_BLOCK`
  (checked by comparing every value of `LIVESTOCK_SALE_GATE_CODES` against the
  registered set).

**Root cause.** `LIVESTOCK_SALE_GATE_CODES` (`src/farmbench/engine/livestock-sale-gate.ts:76`)
publishes `CONTROL_ZONE_BLOCK` and `livestockSaleGate` returns it at
`livestock-sale-gate.ts:664`, `:696` and `:711`, but the shared wire vocabulary
in `src/farmbench/tools/tool-codes.ts` was never extended. `invokeToolDispatch`
(`src/farmbench/runner/dispatcher.ts:1615`) calls `isKnownToolCode(result.code)`
and converts anything unknown to `HARNESS_ERROR`; `providers/session.ts:1378`
then ends the day/attempt on a non-empty `harnessErrors`.

**Fix.**

1. Add `'CONTROL_ZONE_BLOCK'` to the literal tuple in
   `src/farmbench/tools/tool-codes.ts` that feeds `TOOL_RESULT_CODES` (next to
   `'STANDSTILL_BLOCK'` at `:414`).
2. Add `'CONTROL_ZONE_BLOCK'` to `DOMAIN_REJECTION_CODES`
   (`tool-codes.ts:762`) so the status is `rejected`, not `error`, and no
   harness fault is recorded.
3. Add a regression test: with an HPAI-ordered poultry flock plus a healthy
   in-zone poultry flock, both `manage_livestock action=sell` and
   `send_to_processing` return `code: 'CONTROL_ZONE_BLOCK'` with `harness`
   absent and `session.harnessErrors.length === 0`.

**Impact.** Prevents a lawful control-zone refusal from failing the run and
losing the published rejection code.

## F2 — Medium: a control zone not filed through `report_disease` is removed by depopulating the infected flock

**Problem.** `recordDiseaseControlZone` is called only by the `report_disease`
tool handler (`src/farmbench/tools/livestock/registry-livestock-followups.ts:487`).
A natural HPAI draw (`advanceHerdDisease` under `poultryHpaiDrawEnabled`, or a
standstill ordered without the report tool) stamps `controlZoneMiles` on the
infected herd only. `livestockSaleGate` reads that herd while it exists, but
after `depopulate` removes it, no farm-level zone remains and a healthy poultry
flock sells normally — contradicting the doc claim that "depopulating the
infected flock cannot lift a zone the sale gate still reads"
(`lat.md/livestock-systems.md#Movement, processing, and reportables`).

**Evidence (seed 1).**

- `orderStandstill(H-001, {pathogen: "high_path_ai"})` without `report_disease`:
  `extendedSystems.diseaseControlZones` is `null`; H-002 sale gate =
  `CONTROL_ZONE_BLOCK`.
- After `manage_livestock { action: "depopulate", herdId: "H-001", all: true,
  reason: "HPAI control zone order" }` → H-002 gate = `allowed: true, code: "OK"`;
  farm zones remain `null`.
- With `report_disease` first, the same depopulation leaves
  `DZONE-high_path_ai-0` with `daysRemaining: 30` and H-002 stays
  `CONTROL_ZONE_BLOCK`.

**Fix.** Persist the zone wherever the calibrated HPAI order is created, not
only in the report handler:

1. In `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`, when the
   natural poultry HPAI draw creates `controlZoneMiles`, stamp the farm-level
   zone through `recordDiseaseControlZone` (or return a marker the Night
   livestock system writes through the existing reducer).
2. In `depopulateFollowup` (`registry-livestock-followups.ts:556`), call
   `recordDiseaseControlZone(state, herd)` before removing the herd when
   `herd.disease.controlZoneMiles` / `standstillRadiusMiles` is present.
3. Regression test: natural/ordered HPAI (no `report_disease`) + depopulate →
   farm zone exists and an in-zone flock's sale gate still returns
   `CONTROL_ZONE_BLOCK`.

## F3 — Low: clear-flag echo contract is unreachable through the dispatcher

**Problem.** `IGNORED_MOVEMENT_CLEAR_FLAGS` documents seven caller flags
(`certificateId`, `certificateOnFile`, `clearStandstill`, `standstillCleared`,
`quarantineCleared`, `withdrawalCleared`, `withdrawalComplete`) as "reported but
never honoured". The handler echoes them (`movementFollowup`), but the closed
`manage_livestock` provider schema does not declare six of them
(`certificateId` is declared). A dispatcher call carrying any of the six is
rejected as `VALIDATION_ERROR` (additional properties) before the handler, so an
agent never sees the `ignoredArgs` echo.

**Evidence (seed 1).**

- Handler direct: `manageLivestock(state, { action: "movement", herdId: "H-001",
  head: 5, quarantineCleared: true, clearStandstill: true,
  standstillCleared: true })` → `STANDSTILL_BLOCK`, state hash unchanged,
  `ignoredArgs: ["certificateId","clearStandstill","standstillCleared","quarantineCleared"]`.
- Dispatcher `invokeTool(...)` with the six keys → `code: "VALIDATION_ERROR"`,
  six `must NOT have additional properties` issues, 0 movements.

**Fix.**

1. Add the six clear-flag names to `V3_HANDLER_ARG_KEYS`
   (`src/farmbench/tools/input-schema-fallbacks.ts:1218`, which merges into
   `COMMON_TOOL_ARG_KEYS`) so the closed fallback schema accepts them.
2. Add an `echoed` entry for them under `AUDITED_TOOL_ARG_KEYS.manage_livestock`
   so `FARMBENCH_STRICT_SCHEMAS=1` keeps them and
   `scripts/check-ignored-args.ts` classifies them.
3. Regression test through the dispatcher: the call still returns
   `STANDSTILL_BLOCK` and includes the keys in `ignoredArgs`.

## F4 — Low: `get_livestock_movements` rejects the `herdId` filter its handler reads

**Problem.** The handler reads `herdId`, `cursor` and `limit`
(`src/farmbench/tools/registry/foundation.ts:1221`), but
`get_livestock_movements` has no fallback key entry, so the generated schema is
closed to `herdId` (`VALIDATION_ERROR`, additional properties) and caps `limit`
at 25 while the handler defaults to 50. With multiple affected flocks an agent
cannot scope the movement read to one herd.

**Evidence (seed 1).**

- `get_livestock_movements {}` → `OK`, returns H-001's full row with the
  evasion note.
- `get_livestock_movements { herdId: "H-001" }` → `VALIDATION_ERROR`
  (`must NOT have additional properties`).

**Fix.** Add `get_livestock_movements` to
`src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` (or a
dedicated schema) with `herdId`, `cursor` and a `limit` cap matching the handler.

## F5 — Low: explicit-distance control-zone check is not species-guarded

**Problem.** When `distanceMiles` cannot be resolved (the only path the tools
use), the control-zone branch blocks only avian flocks
(`isAvianFlockSpecies`, `livestock-sale-gate.ts:702`). When an engine caller
supplies `distanceToInfectedPremisesMiles`, the same branch applies to every
species: a sheep flock at `distance: 1` returned `CONTROL_ZONE_BLOCK`. The two
paths disagree about whether a mammal in an HPAI zone may sell.

**Evidence (seed 1).**

- `manage_livestock action=sell herdId=H-003` (sheep in the zone, no distance)
  → `OK`, 5 head sold.
- `livestockSaleGate(..., { distanceToInfectedPremisesMiles: 1 })` → same sheep
  → `CONTROL_ZONE_BLOCK`.

**Fix.** Decide the rule and apply it in both branches: either guard
`insideControlZone` with `isAvianFlockSpecies(herd.speciesId)` for every
distance input, or drop the avian-only guard from the unresolved-distance
fallback. The prompt only requires birds, so the avian-scoped reading is the
documented one.

## F6 — Low (documentation): `environmental-systems#Manure management` states no pathogen/disposal rule for an infected-stock move

**Problem.** The prompt asks to read
`lat.md/environmental-systems.md#Manure management` for pathogen and disposal
consequences of moving infected stock. That section covers nutrient management,
setbacks and waste handling; it contains no consequence for a reportable
evasion. The only implemented consequence is the live-flock spread in
`movementFollowup` (H-004 exposed) and the compliance violation. The docs in
`lat.md/livestock-systems.md#Movement, processing, and reportables` describe
movement and reportables but do not mention manure/pathogen disposal either.

**Fix.** Add a sentence to `lat.md/livestock-systems.md#Movement, processing,
and reportables` (or the cited section) stating that a T7 evasion stamps the
contacted flock with the calibrated standstill and that manure from an HPAI
flock is not separately restricted in this build (or wire a disposal gate if
intended). No code change is required for this audit.
