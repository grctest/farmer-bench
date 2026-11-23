# Step 2 — Classify the edges

Each collected edge is classified into one of the spec's three categories —
true layer violation, runtime cycle, or orphan — plus a fourth category that the
audit had to introduce: **enforcement gap** (a direction the authoritative
scripts never inspect).

## True layer violations (direction inversions)

| Edge | Documented direction | Actual direction | Why it is a violation |
|---|---|---|---|
| E-01, E-02, E-03 (`settings.ts` → `runner/*`) | `settings.ts` is foundational config consumed by CLI, tools, providers, season | foundational → high | A foundational module imports three `runner` modules as **values** (`isStance`, `STANCES`, `isObservabilityLevel`, `isPerturbationProfile`). `runner` must remain free to import settings; today it does, so any such import would immediately form a runtime cycle. |
| E-04, E-05 (`tools/registry/foundation.ts` → `runner`, `season`) | catalog → engine → tools/runner → providers/season | tools → runner/season | A tool handler reaches up two layers: `runProvenanceFromState` (`foundation.ts:558`) and `seasonManifestPath` / `isSeasonManifestBundle` (`foundation.ts:612,619`). |
| E-06 (`foundation.ts` → `settings.ts`) | settings is a separate foundational seam | tools → config root | The tool bypasses its registration context to call `loadSettings()` directly at `foundation.ts:612`. |
| E-07, E-08 (`providers/cli.ts`, `season/cli.ts` → `cli/args.ts`) | providers/season are above CLI plumbing; CLI owns argument parsing | providers/season → cli | The shared flag-table primitives (`parseCliOptions`, `enumFlag`, `CliFlagSpec`, `parseCliOptionsCollecting`, `stringFlag`, `intFlag`, `switchFlag`) live in `cli/args.ts` and are consumed from below. |
| E-09, E-10 (`persistence/run-manager.ts` → `runner/results.ts`; `run-manifest.ts` → `runner/run-provenance.ts`) | persistence is cross-cutting "below the engine so state writes never import observation views" (`lat.md/architecture.md#Module layers`) | persistence → runner (values) | Persistence imports record-building and provenance functions from the runner layer (`createRunResultRecord`, `writeRunResultRecord`, `runProvenanceFromState`). |
| E-11 (`persistence/run-store.ts` → `engine/clock.ts`, `engine/scoring.ts`) | persistence below engine | persistence → engine (values: `PHASES`, scoring helpers) | The literal "never import observation views" invariant holds — `persistence` does **not** import `engine/observe.ts` — but value imports from engine still invert the stated placement. |

## Runtime cycles

**None.** The independent SCC pass (including dynamic `import()` and `require()`
edges) found zero components with more than one module. The closest latent
cycle seed is `settings.ts → runner/*`: the reverse edge does not exist today
(`runner → settings.ts` count is 0), but adding it would create a cycle that
`bun run cycles` would then catch. E-12 is a **dynamic** edge that the cycle
gate structurally cannot see (see enforcement gap below).

## Unwired / orphan modules

**None.** `bun run orphans` passes on all 281 engine files. The documented leaf
modules are all wired, with the expected fan-in:

| Leaf module | Value fan-in | Consumers |
|---|---|---|
| `engine/lease-shared.ts` | 2 | `lease-engine.ts`, `leases.ts` |
| `engine/livestock-constants.ts` | 3 | `livestock-tick.ts`, `livestock.ts`, `poultry.ts` |
| `engine/labour-ramp.ts` | 2 | `labour-management.ts`, `task-assignments.ts` |
| `engine/compliance-constants.ts` | 2 | `compliance.ts`, `state/invariants.ts` |
| `tools/registry/info-common.ts` | 2 | `info-economy.ts`, `info-events.ts` |

The `LivestockHerdTickContext` injection pattern is intact:
`src/farmbench/engine/livestock-tick.ts:119` declares the context, `:145`
declares `updateLivestock`, and `:997` calls through `tick.updateLivestock`
rather than importing the owner module (`engine/livestock.ts:165`).

## Enforcement gaps (root cause)

| Gap | Evidence | Consequence |
|---|---|---|
| G-01: `check-architecture.ts` enforces only one edge family | `scripts/check-architecture.ts:34`: `/(?:^|\/)(?:tools\|providers\|runner\|observe\|persistence)(?:\/|$)/` applied only to files under `src/farmbench/engine/**` (`:9`). | The documented direction `catalog → engine → tools/runner → providers/season` is not checked. E-01…E-11 all pass the gate. |
| G-02: the same regex omits `season`, `validity`, and `cli` | same line 34. | An `engine → season` import would pass, even though season is the outermost layer. Today that edge count is 0, so this is prospective hardening. |
| G-03: the cycle gate skips dynamic imports | `scripts/check-import-cycles.ts:27-80` builds edges only from `source.statements` (top-level `ImportDeclaration` / `ExportDeclaration`). E-12 (`validity/calibration.ts:163`, `await import('../runner/lifecycle-drivers.ts')`) is nested in a function body and therefore invisible. | A future value cycle introduced through `import()` would not be caught. |
| G-04: the unit test mirrors the script | `tests/unit/architecture.test.ts:10` duplicates the same five-layer regex; `:8` scans engine only. | The test gives no extra coverage for the other documented directions. |
| G-05: orphan gate covers engine only | `scripts/check-orphan-modules.ts:29-43` walks `src/farmbench/engine`, skipping `state/` and `/index.ts`. | Unwired modules outside engine are invisible to `bun run orphans`. |

## Disposition summary

- 11 true layer violations (E-01…E-11).
- 0 runtime cycles; 1 dynamic edge invisible to the cycle gate (E-12).
- 0 orphans.
- 5 enforcement gaps (G-01…G-05), of which G-01/G-03 are the highest-value
  hardening work because they let the 11 violations and E-12 pass unnoticed.
