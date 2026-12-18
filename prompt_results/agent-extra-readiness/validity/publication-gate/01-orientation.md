# Stage 1 - Orientation

Does the agent see which V1-V9 gate IDs exist and which require an independent
verifier before it acts?

## What the docs promise

- `lat.md/validity.md#Publication gates` (line 9): ten always-on gates
  (V1-V9, V13) plus conditional V10-V12, with
  `src/farmbench/validity/gates.ts#GATE_NAMES` authoritative.
- `lat.md/validity.md#Independent verifiers` (line 67): "V1, V3, V9 and V13 fail
  closed without them", and the release path supplies hooks from
  `src/farmbench/validity/production-verifiers.ts#productionVerifiersSatisfied`.
- `lat.md/validity.md#Default and strict publication profiles` (line 91):
  `farmbench validity`/`publish` pass `strict` unless `--profile default` is
  given, so all thirteen ids are required on the CLI path.
- `lat.md/cli-and-operations.md` (line 15): the CLI `validity`/`publish`
  commands "call the publication gate with the strict profile by default",
  accept `--board` for V10 and `--attempts` for V1, and `publish` is "an
  explicit dry run that emits no artifact".

## What the code does

- The enumeration exists and is exhaustive where TypeScript can enforce it:
  `src/farmbench/validity/gates.ts#ValidityGateId` (lines 25-38) is the
  V1-V13 union, and `GATE_NAMES` (lines 308-322) is a `Record<ValidityGateId,
  string>`, so a new id cannot compile without a name.
- The required sets are hand-written arrays beside it: `MANDATORY_GATE_IDS`
  (lines 325-336) and `STRICT_RELEASE_GATE_IDS` (lines 340-354). Neither is
  derived from `ValidityGateId`, and `evaluateValidityGates` (lines 478-603)
  builds each gate result with a hand-written branch rather than iterating the
  union.
- A second copy of the enumeration lives in the dashboard:
  `src/_elysia/app/src/validity-summary.ts` `GATE_LABELS` (lines 77-94) and
  `RELEASE_GATE_IDS` (line 94), consumed by
  `#buildReleaseGates` (lines 544-570) and `#buildValidityRelease`
  (lines 575-600) in the `runs` release route.
- The agent's tool surface has no validity, publication or gate tool. A scan
  of the tool sources for validity/publish/release names finds none; the
  registry is assembled from `src/farmbench/tools/registry.ts#TOOL_REGISTRY`
  and filtered by `#availableToolsForState`.
- `get_run_config` (`src/farmbench/tools/registry/foundation.ts#foundationToolEntries`,
  entry at line 205, handler `#runConfigReport` at lines 903-912) reports only
  `configId`, `difficulty`, `observabilityLevel`, `perturbationProfile` and
  `runConfig`. It does not report stance, inspection probability, seed
  commitment, rankability or any gate id.
- `get_season_manifest` (entry at line 259, handler `#invokeE2` lines
  1044-1060, phase `'*'` at line 1322) returns the whole persisted
  `SeasonManifestBundle`, whose `AttemptManifest` rows carry the effective
  `seed` (`src/farmbench/season/orchestration.ts#AttemptManifest`, line 75),
  `stance`, `inspectionProbability` and `runConfigIdentity`.
- `src/farmbench/engine/observe.ts#buildObservation` (line 4013) projects
  farm, market, herd and work state but no validity, rankability or
  publication state.

## What works

- The gate vocabulary is complete and documented: V1-V13 all have names and
  the strict profile has one list of all thirteen.
- An operator can read the gate set from `lat.md/validity.md`, from the CLI
  `--help`, and from the dashboard ladder.
- `get_run_config` at least exposes the three fairness knobs that a run is
  actually executed under, and `get_season_manifest` exposes the committed
  attempt rows.
- The schema-fallback surface the prompt points at is live, not a dead end:
  `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` is
  imported by `src/farmbench/runner/tool-validation.ts` (line 13),
  `src/farmbench/tools/registry.ts` (19), `registry-types.ts` (8),
  `registry/schema-extras.ts` (10), `registry/inputs.ts` (47) and
  `src/farmbench/runner/dispatcher.ts` (59), so generated schemas and dispatch
  validation share one surface.

## What is broken or missing for an AI agent

### PG-26 (Medium) - No in-band orientation: the agent cannot see gate ids, verifier requirements, rankability or publication state

The only public surfaces that mention V1-V13 are the operator docs and the
dashboard. Inside a run the agent has no tool that lists the gates, no
observation field for rankability or exclusion, and no way to ask "what must
pass before this season can publish". It has to infer everything from prose it
may never see.

- Evidence: `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (no validity tool);
  `src/farmbench/tools/registry/foundation.ts#runConfigReport` (lines 903-912);
  `src/farmbench/engine/observe.ts#buildObservation` (line 4013);
  `src/_elysia/app/src/validity-summary.ts#buildReleaseGates` (dashboard-only).
- Fix: register a read-only `get_validity_status` tool (phase `'*'`) that
  returns the gate ids, `MANDATORY_GATE_IDS`, `STRICT_RELEASE_GATE_IDS`, each
  gate's verifier requirement, the current run's rankability and any stored
  release report; add a compact `validity` block to the observation.

### PG-14 (Medium) - Gate enumeration is duplicated and never iterated from one source

`ValidityGateId`, `GATE_NAMES`, `MANDATORY_GATE_IDS`, `STRICT_RELEASE_GATE_IDS`
and the dashboard's `GATE_LABELS`/`RELEASE_GATE_IDS` are five hand-maintained
views of the same set. `GATE_NAMES` is exhaustively checked by the compiler, but
`MANDATORY_GATE_IDS` and `STRICT_RELEASE_GATE_IDS` are `readonly
ValidityGateId[]`, so a new id can be silently omitted from the mandatory or
strict sets and from `evaluateValidityGates`'s hand-written emission list.

- Evidence: `src/farmbench/validity/gates.ts#ValidityGateId` (25-38),
  `#GATE_NAMES` (308-322), `#MANDATORY_GATE_IDS` (325-336),
  `#STRICT_RELEASE_GATE_IDS` (340-354), `#evaluateValidityGates` (478-603);
  `src/_elysia/app/src/validity-summary.ts#RELEASE_GATE_IDS` (94).
- Fix: define one `GATE_IDS` tuple with `satisfies readonly ValidityGateId[]`
  and derive the name record, mandatory set and strict set from it; add a
  compile-time exhaustiveness test; have the dashboard import the published
  ids instead of re-listing them.

### PG-09 (High) - `get_season_manifest` exposes attempt seeds to the agent in every phase

The tool returns the persisted manifest verbatim, including each attempt's
effective `seed` and `baseSeed`. The benchmark's own disclosure contract says
the effective seed is operator-held until disclosure
(`lat.md/validity-evidence.md#Capabilities and disclosure`;
`src/farmbench/validity/disclosure.ts#assertSeedDisclosure`), and
`src/farmbench/runner/results.ts#stripPrivateArtifactFields` removes `seed`
from exported artifacts. The tool bypasses that boundary and is available in
every phase. It also reads `loadSettings().dataDir` rather than the session's
data directory, so it can show a different season's manifest than the run's.

- Evidence chain: `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`
  (entry 259) -> `#invokeE2` (1044-1060) -> `seasonManifestPath(loadSettings().dataDir, seasonId)`
  -> `JSON.parse(readFileSync(...))` -> returns `{ manifest }` with
  `AttemptManifest.seed` (`src/farmbench/season/orchestration.ts`, line 75).
- Fix: project the manifest through a public view that drops `seed`,
  `baseSeed` (or discloses only committed base seeds), `archivePath` and
  diagnostics; resolve the data directory from the invocation context, not
  global settings; if an agent really needs its seed, make it an explicit,
  audited opt-in.

### PG-25 (Low) - "V6" means two different things in the agent surface

Validity gate V6 is "Exploit resistance"
(`src/farmbench/validity/gates.ts#GATE_NAMES`), while `v6ObservationViews`,
`V6_HANDLER_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts`, line
1129) and `lat.md/scoring.md`'s "Schema, observation and NAV" section use v6
for the tool-schema/observation version. An agent or auditor told "check V6"
cannot tell which V6 is meant.

- Fix: rename the schema/observation version to a non-gate label (for example
  `obs-v6`/`schema-v6`) or namespace gate ids (`validity:V6`).
