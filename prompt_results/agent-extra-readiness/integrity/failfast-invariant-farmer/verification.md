# Verification

Verification run on 2026-12-29 against `/workspace/farmer-bench` (Bun 1.5.0; repo pins 1.3.14). Four evidence classes are used: `source-verified`, `runtime-probed` (fixed seed `"1"`), `committed-reference` (existing seed-1 year artifacts) and `lat.md` (design intent).

## Anchor and live-caller verification

| Anchor | File | Symbol | Live production callers |
|---|---|---|---|
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes, exported | 14 direct call sites: `dispatcher.ts:1660`, `tick.ts:122`, `snapshot-storage.ts:378`, `run-manifest.ts:119`, `facade.ts:221/281/337/386`, `effects.ts:117`, `scheduler/index.ts:1601`, `scenario.ts:825`, `machinery-repair.ts:463`, `cli/commands/verify-run.ts:28`, `_elysia/.../runs.ts:1050`; pinned legacy reference `run-store.ts:1114`. |
| `src/farmbench/engine/state/canonical.ts#toCanonical` | yes | yes, exported | **No boundary caller.** Only `encodeCanonical`/`hashCanonical`/`roundTripCanonical` inside `canonical.ts`, which feed `model-canonical.ts`, whose only callers are `tests/property/engine/state-canonical.test.ts`. |
| `src/farmbench/engine/state/canonical.ts#parseCanonicalEnvelope` | yes | yes, exported | **No boundary caller.** Only `roundTripCanonical` inside `canonical.ts` (and through `model-canonical.ts` tests). |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes, exported | `tools/registry/observe.ts:350`, `runner/play.ts:176`, `runner/delegation.ts:123`, `validity/performance.ts:188`, plus internal `observe.ts` callers. |
| `src/farmbench/tools/input-schema-fallbacks.ts#toolSchemaStatus` / `#schemaRolloutReport` | yes | yes, exported | `runner/tool-validation.ts:24-27,276`, `tools/registry/observe.ts:393` (also `installSchemaRolloutTools` at `tool-validation.ts:21`). |
| `src/farmbench/runner/dispatcher.ts#invokeTool` hub call | yes | yes | `dispatcher.ts:1658-1677` calls `assertStateInvariants` and `assertNoCatalogReferences` for every non-read-only call or changed state, then rejects without assigning `session.run`. |

`src/farmbench/engine/state/canonical.ts` has 68 lines; `invariants.ts` 2,121 lines; `observe.ts` 6,701 lines.

## Fixed-seed probe log (`seed 1`, 2026-12-29)

Probe scripts were run from an ephemeral directory (`/tmp/failfast-probes/`) so the report's `prior/` and `probes/` folders were untouched. The exact commands and observed output are recorded below.

### P1 — orientation (`get_observation`, seed 1)

```
bun /tmp/failfast-probes/probe-01-orientation.seed1.ts
```
Observed: `get_observation` code `OK`, 62 top-level keys (`fields`, `readiness`, `pendingInputs`, `opportunities`, `deadlines`, `alerts`, `capabilities`, `stateHash`, `navBasis`, ...), `fieldCount: 1`; `enablingTool` hints present in 18 top-level sections; `providerVisibleTools: 533` (probe 05). Opening state hash `05f4e207...c29`.

### P2 — tool commit gate and fail-fast rejection (seed 1)

```
bun /tmp/failfast-probes/probe-02-commit-gate.seed1.ts
```
Observed:
- `fertilise_field` with invalid arguments -> `VALIDATION_ERROR`, `ok: false`, `stateHashBefore === stateHashAfter` (`unchanged: true`).
- Corrupt `finance.cashCents` in memory then `end_phase` -> `VALIDATION_ERROR`, `data.reason: "INVARIANT_VIOLATION"`, `data.message: "ledger cash must equal the finance cash balance"`, `stateStillCorrupt: true` (commit aborted).
- Corrupt `field.weedSeedbank = 7` then `end_phase` -> `VALIDATION_ERROR`, `reason: "INVARIANT_VIOLATION"`, `message: "weed seedbank on F-001 is out of bounds"`, `stateStillCorrupt: true`.
- Read-only `get_observation` on the corrupt in-memory state -> `OK` (hub skipped; see finding F3).

### P3 — Night-close tick and deep-invariant rejection (seed 1)

```
bun /tmp/failfast-probes/probe-03-tick-validate.seed1.ts
```
Observed: clean day walk `morning->afternoon->evening->night->morning` reached day 2 with a changed hash at every phase. A deep field-chemistry violation thrown into `endPhase` at either `morning` or `night` threw `"weed seedbank on F-001 is out of bounds"` (i.e. the hub is reached during morning too).

### P3b — tick cadence (`runTick` vs standard systems, seed 1)

```
bun /tmp/failfast-probes/probe-03b-runTick-cadence.seed1.ts
```
Observed on the same corrupted state: `assertSummaryInvariants` = pass; `assertStateInvariants` = `TypeError: weed seedbank on F-001 is out of bounds`; `runTick(..., {validate:false})` with no systems = pass; `runTick(..., {validate:true})` with no systems = throw; `runTick(..., {validate:false})` with `createStandardSystems({})` = throw (because the scheduler pass calls the hub at `scheduler/index.ts:1601`).

### P4 — persisted read gate (seed 1)

```
bun /tmp/failfast-probes/probe-04-persisted-read.seed1.ts
```
Observed: clean snapshot read returns the state (day 1, morning). Tampering `state_json` alone -> `PersistedDataError` code `STATE_HASH_MISMATCH`. Tampering a deep invariant **and** recomputing the stored SHA-256 -> `PersistedDataError` code `INVALID_PERSISTED_DATA`, message `"weed seedbank on F-001 is out of bounds"`.

### P5 — tool surface and schema rollout (seed 1)

```
bun /tmp/failfast-probes/probe-05-orientation-surface.seed1.ts
```
Observed: phase `morning`; `providerVisibleTools: 533`; `availableInPhase: 520`; `readOnlyVisible: 183`; `mutatingVisible: 350`; schema rollout `total: 526` (`hand-written: 111`, `generated: 415`, `permissive: 0`, `unknown: 0`); unknown tool returns `NOT_FOUND`.

### P6 — delegated validator count (seed 1)

```
bun /tmp/failfast-probes/probe-06-verdicts.seed1.ts
```
Observed: `stateInvariantVerdicts` returns **85 domains**, `failing: []` on the seed-1 opening state.

### P7 — provider-visible vs registered tools

```
bun /tmp/failfast-probes/probe-07-registry-counts.ts
```
Observed: `TOOL_REGISTRY` 526; `providerVisibleTools` 533 (7 alias entries not in the schema-rollout registry, e.g. `request_consultation`, `get_field_weather`, `set_field_layout`).

### P8 — canonical envelope helper self-test

```
bun /tmp/failfast-probes/probe-08-canonical-envelope.seed1.ts
```
Observed: `toCanonical('probe', {b:1,a:2})` builds `{version:1, kind:'probe', payload:{b,a}}`, round-trips to `{a:2,b:1}`, and `parseCanonicalEnvelope` rejects `version: 999` with `unsupported canonical version: 999`. This proves the helper works; it does not prove boundary use (see P1/P2).

## Committed seed-1 reference artifacts (year scale)

- `docs/reference/scripted-year-baseline.json`: `driver: "scripted_farm_year"`, 365 days, seed `"1"`: `outcome: "completed"`, `openingNavCents: 35110638`, `terminalNavCents: 12064668`, `profitCents: -23045970`, `profitable: false`, `harvestedCropLots: 0`, `finalHash: "362bcd64...f8c8b"`. This run drives the dispatcher (`runScriptedFarmYears(..., 'dispatcher', ...)`).
- `realism/bench/bench.json`: full-year seed `"1"`, 1,460 ticks, grid enabled, `finalStateHash: "a8713b8e...e54c8"`.

No attempt/manifest field records invariant-check counts or verdict summaries; year-scale hub evidence is therefore indirect (see finding F4).

## `lat.md` references resolved

| Reference | Resolved | Relevant claim |
|---|---|---|
| `lat.md/invariants.md#Invariant hub` | yes | hub is the only entry point; runs cross-cutting checks then delegates |
| `lat.md/state-model.md#Canonical envelopes` | yes | explicitly says `toCanonical`/`parseCanonicalEnvelope` have no production caller |
| `lat.md/error-model.md` | yes | taxonomy and fail-fast boundary errors |
| `lat.md/engine-support.md` | yes | `applyEffects` calls `assertStateInvariants` after effects |
| `lat.md/simulation.md#Tick ordering` | yes | `runTick` checks invariants by default; facade resolves to night-close |

## Limitations

- A full 365-day live dispatcher year was not executed: the environment takes ≈10 s+ per simulated day, so the four-phase walk and committed seed-1 artifacts were used instead. All year-scale statements about the hub are therefore `committed-reference` + `source-verified`, not live-rerun evidence.
- `scripts/check-helper-callers.ts` passes for the helper modules; caller analysis here is focused on the prompt-named helpers and the hub/envelope seam, not an exhaustive symbol census of every `lat.md` link.
- The probes ran against a fresh seed-1 opening state; they did not force a corrupt state through the real provider loop (which is guarded at attempt level by `AttemptHarnessFailure`).
