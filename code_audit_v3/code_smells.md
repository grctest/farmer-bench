# Code Smells & Technical Debt

This document focuses on structural quality: SRP/SOLID violations, duplication,
naming collisions, hidden coupling, and maintainability risk. Functional and
measurement defects are covered in the benchmark, integration, performance, and
error-handling documents.

## Metrics snapshot

| Metric | Value |
|---|---|
| TypeScript files under `src/` | 419 |
| Lines under `src/` | 156,855 |
| Exported functions | 2,340 |
| Files over 500 lines | 104 |
| Files over 1,000 lines | 42 |
| `if (` sites | 6,469 |
| Explicit `any` types | 0 |
| `@ts-ignore` / `@ts-expect-error` | 0 |
| `TODO` / `FIXME` / `HACK` markers | 0 |
| Agent tools registered | 237 |
| Agent tools with declared input schema | 3 |
| `get_*` read tools | 91 |

The absence of `TODO`/`any` markers and the strict compiler configuration are
positive signals. The problems are concentrated in scale, duplication, and
unused integration seams rather than in type escapes.

## CS-01 — Giant functions and modules

**Severity: Medium (High regression risk in engine/tool hot paths)**

Several core functions are effectively whole modules:

- `manageBees` in `src/farmbench/tools/livestock/registry-livestock-bees.ts:34`
  spans roughly 1,300 lines and dispatches 14 action branches with inline
  validation, economics, ledger posting, and response shaping.
- `createLivestockSystem` in `src/farmbench/engine/livestock.ts:333` spans
  roughly 1,090 lines inside a single returned `run` closure.
- `createMarketSystem` (`src/farmbench/engine/market-system.ts:90`),
  `runProviderDay` (`src/farmbench/providers/session.ts:409`), and
  `openRunStore` (`src/farmbench/persistence/run-store.ts:295`) are each
  300–430 lines.
- `applyCropWorkOrderCompletion` (`src/farmbench/engine/crop-completion.ts:332`)
  is about 810 lines.

These are not merely long files. They combine policy, validation, persistence,
telemetry, and response formatting in one scope, which makes unit testing and
review difficult and encourages copy/paste when a new action is added.

**Before (shape):**

```ts
export function manageBees(state, args, context) {
  const action = stringArg(asRecord(args), 'action') || 'inspect';
  if (action === 'inspect') { ... }
  if (action === 'place') { ... }
  if (action === 'feed') { ... }
  // 11 more branches, each with its own validation and ledger writes
}
```

**After (shape):**

```ts
type BeeActionHandler = (
  state: FarmState,
  input: Record<string, unknown>,
  context: ToolInvocationContext | undefined,
) => ToolInvocationResult;

const BEE_ACTIONS: Readonly<Record<string, BeeActionHandler>> = {
  inspect: inspectColony,
  place: placeColony,
  feed: feedColony,
  // one named, testable function per action
};

export function manageBees(state, args, context) {
  const input = asRecord(args);
  const action = stringArg(input, 'action') || 'inspect';
  const handler = BEE_ACTIONS[action];
  if (handler === undefined) {
    return { state, code: 'UNKNOWN_ACTION', data: { action } };
  }
  return handler(state, input, context);
}
```

The same pattern applies to `createLivestockSystem`: extract tick phases into
named helpers (`advanceBedding`, `advanceForage`, `advanceDisease`, etc.) and
compose them in the system closure. This preserves all existing behavior while
making each rule independently testable.

**Related tooling gap:** `scripts/check-file-length.ts` permits 1,500 lines and
does not measure function complexity. The codebase therefore satisfies the
gate while containing many files and functions at the limit.

Recommendation: add a per-function length/complexity budget (for example a
Biome `noExcessiveCognitiveComplexity` rule plus a 150-line function cap) and
ratchet existing offenders rather than blocking all progress at once.

## CS-02 — Two execution paths with divergent semantics

**Severity: High**

The dispatcher path (`invokeTool` in `runner/dispatcher.ts`) and the direct path
(`invokeDirectTool` in `runner/scripted.ts:900`) implement the same conceptual
operation but differ in load-bearing behavior:

| Concern | Dispatcher | Direct (`invokeDirectTool`) |
|---|---|---|
| Tool arguments schema | `validateToolArgs` before handler | none |
| JSON shape/size limits | checks object shape and `MAX_ARGS_BYTES` | none |
| State-based tool availability | `availableToolsForSession` | phase check only |
| Prerequisite domains | checked | not checked |
| `get_observation` projection | `applyObservability` + transcript | raw handler result |
| `includeYesterday` context | passed | not passed |
| Handler exceptions | classified into envelopes | propagate |
| Idempotency, failure locks, transcript | yes | no |
| Persistence commits | yes (when session configured) | no |

The divergence is acknowledged in `runner/invoke-guards.ts:10-18`, but keeping
two implementations means every new guard, observation rule, or error
classification must be implemented twice. Tests that compare both paths cover
a happy-path driver, not these differences.

**Before:**

```ts
const invoke = (name: string, args: unknown = {}) =>
  executionPath === 'direct'
    ? invokeDirectTool(session, name, args)
    : invokeTool(session, name, args);
```

**After:**

```ts
// One core; direct mode only disables envelope/persistence decoration.
export async function invokeToolCore(
  session: ToolSession,
  name: string,
  args: unknown,
  options: { readonly envelope: boolean; readonly persist: boolean },
): Promise<ToolEnvelope> {
  const validated = validateToolArgs(findTool(name)!, args);
  // shared availability, bankruptcy, prerequisite, schema, handler, error,
  // observation, and reflection logic
}
```

If direct mode must stay for deterministic driver tests, implement it as a thin
adapter over the same core with `envelope: false, persist: false`, and add
differential tests for invalid arguments, unavailable tools, noisy
observations, and handler exceptions.

## CS-03 — Same-named helpers with different semantics

**Severity: Medium (High confusion risk at the public boundary)**

The engine exports several functions whose names imply one contract but whose
implementations differ:

| Name | Implementations | Difference |
|---|---|---|
| `transactionRoundTripLossCents` | `engine/commercial-helpers.ts:81`, `engine/operational-rule-helpers.ts:18`, `engine/transaction-friction.ts:339` | One delegates to a friction helper, one is raw arithmetic, one validates finite non-negative inputs. `public-engine.ts:599` exports the **unvalidated** version, while `tools/registry/markets.ts:50` imports the validated friction version. |
| `gradeDiscountCents` | `engine/elevator.ts:258`, `engine/market-sale-paths.ts:24` | One looks up a discount-table value from a grade; the other computes an absolute discount from price × quantity. |
| `restPaddock` | `engine/grazing.ts:273`, `engine/housing.ts:367` | One applies a multi-day growth/rest model; the other adds rest days and decays parasite load. |
| `zoneHistoryKey` | `engine/field-history.ts:141`, `engine/field-zones.ts:397` | Identical body duplicated in two modules. |

**Before:**

```ts
// operational-rule-helpers.ts
export function transactionRoundTripLossCents(buy, sell, fees) {
  return buy + fees - sell; // no validation
}

// transaction-friction.ts
export function transactionRoundTripLossCents(buy, sell, fees) {
  requireFiniteNonNegative(buy, 'buy'); // validated
  requireFiniteNonNegative(sell, 'sell');
  requireFiniteNonNegative(fees, 'fees');
  return buy + fees - sell;
}
```

**After:**

```ts
// transaction-friction.ts is the only implementation.
export function transactionRoundTripLossCents(
  buyCents: number,
  sellCents: number,
  feesCents: number,
): number {
  requireFiniteNonNegative(buyCents, 'buy');
  requireFiniteNonNegative(sellCents, 'sell');
  requireFiniteNonNegative(feesCents, 'fees');
  return buyCents + feesCents - sellCents;
}

// Re-export from the public API and tool call sites; delete the copies by
// changing their imports, not by removing behavior.
export { transactionRoundTripLossCents } from './transaction-friction.ts';
```

For `gradeDiscountCents` and `restPaddock`, rename by intent
(`gradeDiscountTableCents` vs `gradeDiscountFromPriceCents`,
`restPaddockGrowth` vs `extendPaddockRest`) and keep one implementation per
concept. The duplicate `zoneHistoryKey` should be imported from one module.

## CS-04 — Duplicated constants and calendar arithmetic

**Severity: Medium**

`DAYS_PER_CROP_YEAR` is declared independently in seven files:

- `engine/clock.ts:3`
- `engine/financial-report.ts:14`
- `engine/observe.ts:28`
- `runner/conduct.ts:11`
- `runner/dispatcher.ts:49` (via `runner/limits.ts`)
- `runner/limits.ts:15`
- `tools/registry/observe.ts:55`

The literal `365` appears 481 times and `1460` appears 8 times. Two constants
are stale or unused:

- `MAX_ROUNDS_PER_DAY = 16` (`engine/clock.ts:52`) is exported but unused, and
  the actual interactive budget is 13 rounds (`morning 5 + afternoon 4 +
  evening 4`).
- `SEASON_HORIZON_DAYS = 365` (`season/manager.ts:6`) is exported but never
  used; the season default is one day (`season/orchestration.ts:193`).

This is a DRY violation with future correctness risk: changing the crop year
would require coordinated edits across many modules, and hashes/prompts could
silently disagree if one copy changes.

**Before:**

```ts
const DAYS_PER_CROP_YEAR = 365;
const tick = yearIndex * 365 + day;
```

**After:**

```ts
// core/calendar.ts
export const DAYS_PER_CROP_YEAR = 365;
export const PHASES_PER_DAY = 4;
export const TICKS_PER_CROP_YEAR = DAYS_PER_CROP_YEAR * PHASES_PER_DAY; // 1460

// all call sites
import { DAYS_PER_CROP_YEAR } from '../core/calendar.ts';
const tick = yearIndex * DAYS_PER_CROP_YEAR + day;
```

Keep compatibility exports in `runner/limits.ts` if external callers depend on
them, but make them re-exports of the core constants.

## CS-05 — Manual barrel exports at large scale

**Severity: Medium**

`src/farmbench/index.ts` is 1,282 lines and `public-engine.ts` is 1,079 lines.
Together they re-export hundreds of engine symbols, plus `ops-surface.ts`
re-exports runner, season, provider, and tool APIs. The explicit allow-list
intent is good, but the manual surface is now large enough that:

- every engine rename requires synchronized edits in two or more barrels;
- unrelated internal helpers become part of the public API by accident;
- a single giant module creates a large import graph for consumers and tests.

**Before:**

```ts
export {
  addDays,
  advanceCropStandTick,
  // ... 600 more names
} from './public-engine.ts';
```

**After:**

```ts
// index.ts stays a thin router.
export * from './public/engine.ts';   // explicit, reviewed facets
export * from './public/runner.ts';
export * from './public/season.ts';

// A generated API manifest pins the public names and their owning module,
// and CI fails when the manifest and barrels drift.
```

Split by facet (`engine`, `runner`, `season`, `providers`, `tools`) and generate
the manifest from the source declarations rather than hand-editing two lists.

## CS-06 — Implemented but unwired functionality

**Severity: High in aggregate**

A separate document, [integration_gaps.md](./integration_gaps.md), lists these
in detail. The structural smell is that several complete subsystems have no
production caller:

- managed-run lifecycle (`createManagedRun`, `finishManagedRun`,
  `failManagedRun`) is exported but not used by `season`;
- `SessionPersistence` is never supplied in a production path, so
  `commitPhase`, snapshots, transcripts, and replay data are never written;
- sealed result provenance, result fingerprints, and manifest content seals
  are not written or verified;
- `classifyFailure` and the `no_action_response`/`harness_error` taxonomy are
  not used by the provider session;
- `buildStewardshipReport`, `buildRunNavAudit`, `sessionOperatorTelemetry`,
  `compareRunResultRecords`, and `rebuildReportFromStoredScore` have no
  production callers;
- `applyDifficultyToCatalog`/`applyDifficultyToState` are not on the normal
  `createRun` path;
- the supply-shock system and the equipment/climate catalog views are not
  connected to standard system assembly.

The audit recommendation is explicitly **not** deletion. These are valuable
pieces whose integration points are missing. Wire them into the season/run
lifecycle, then remove only true duplicates after the call graph is complete.

## CS-07 — Naming and contract inconsistencies

**Severity: Medium**

Observed inconsistencies:

- **Run-mode vocabulary:** `observability` vs `observabilityLevel`,
  `perturbation` vs `perturbationProfile`, `phase` vs `SessionPhase`, and
  `executionPath` only in some result types.
- **Argument spelling:** `TOOL_ARG_ALIASES` normalizes selected snake_case IDs,
  but `financialReportTool` manually reads `from_day`/`fromDay` and
  `to_day`/`toDay` (`tools/registry/observe.ts:84-88`), and
  `parseHiveBriefing` manually accepts `waterCheckPassed`/
  `water_check_passed` (`tools/livestock/registry-apiary-upkeep.ts`). Each
  manual alias path is another place for a typo.
- **Success semantics:** `ToolEnvelope.ok` is `code === 'OK'`, while drivers
  and personas treat `QUEUED` and `PARTIAL_FILL` as successful outcomes
  (`runner/lifecycle-drivers.ts:812`, `runner/personas.ts:151`).
- **Error codes:** `UNKNOWN_TOOL` is a boundary code, `NOT_FOUND` is the
  canonical taxonomy entry, and `canonicalToolCode` is never called. Handler
  results are typed as `string`, so typos are not compile errors.
- **Manifest naming:** `archiveSeal` in a season manifest is a hash of attempt
  content hashes, not archive content; `assertSeasonCloseable` computes a
  different archive-content seal under the same concept name.

**Before:**

```ts
const rawFromDay = input.from_day !== undefined ? input.from_day : input.fromDay;
const rawToDay = input.to_day !== undefined ? input.to_day : input.toDay;
const ok = result.code === 'OK';
```

**After:**

```ts
// One alias table for all snake/camel spellings that survive the boundary.
const input = normalizeToolArgKeys(asRecord(args));
const fromDay = numberArg(input, 'fromDay', 0);

// One typed status:
type ToolStatus = 'ok' | 'queued' | 'partial' | 'rejected' | 'error';
const status = toolStatusForCode(result.code);
```

Define `ToolResultCode` as a union (or generated inventory), use it in
`ToolInvocationResult`, and make the success predicate a single shared helper.

## CS-08 — Imports after declarations

**Severity: Low**

Seven modules place `import` statements after top-level declarations, for
example:

- `tools/livestock/registry-livestock-bees.ts:1338` imports hives helpers at
  the bottom of the file, after `manageBees`;
- `runner/results.ts:707` imports `medianTerminalNavCents` in the middle of the
  module;
- `season/pilot.ts:77`, `validity/calibration.ts:21`,
  `validity/competitors.ts:18`, `tools/registry/housing.ts:64`, and
  `engine/scheduler/index.ts:739` do the same.

ESM hoists imports, so this is usually harmless, but it hides dependency
cycles, defeats organize-imports tooling, and makes the dependency graph
harder to read. Move all imports to the top block and let Biome's import
organizer enforce it.

## CS-09 — Comment and contract drift

**Severity: Low**

Some comments describe behavior that the code does not implement:

- `providers/transport.ts` claims a timed-out request stops consuming tokens,
  but the adapters do not cancel the underlying SDK request (see
  `error_handling.md` EH-07).
- `season/manifests.ts` says the manifest is written "without overwriting
  silently", but `rename()` replaces an existing final file.
- `runner/lifecycle-drivers.ts` describes difficulty as applying "opening
  state and catalog shocks", while the normal `createRun` path applies only
  capital and labels; parcel quality is not applied.
- `tools/README.md` and several registry comments describe a staged schema
  rollout, but only three tools have schemas, so the default is effectively the
  unvalidated path.

Drift is inevitable in fast-moving code, but these comments reduce trust in the
review process. Prefer comments that state the current invariant and point to
the enforcing test or gate.

## CS-10 — `FarmState` as a broad optional extension surface

**Severity: Medium**

`engine/state/types.ts` defines a large `FarmState` with many optional
seams (`extendedSystems`, `climate`, `supplyShocks`, `genetics`, `options`,
`negotiation`, `memory`, `evidence`, etc.). Optionality keeps legacy hashes
stable, which is valuable, but it also means:

- many systems must defensively handle absent sub-states;
- a missing integration is indistinguishable from an intentionally absent
  feature;
- state invariants and serialization must special-case many combinations.

This is not a request to collapse the model. Keep the seams, but add a
`hasDomain(state, domain)` capability map and per-domain invariant registration
so absent versus misconfigured states are explicit, and so system assembly can
assert that every enabled domain has its catalog view.

## SOLID / DRY / KISS scorecard

| Principle | Assessment | Evidence |
|---|---|---|
| **Single Responsibility** | Mixed | Engine domains are mostly separated, but giant system closures and 1,300-line action handlers combine policy, validation, and I/O. |
| **Open/Closed** | Weak in tool handlers | Adding a bee/livestock action edits a giant `if (action === ...)` chain; new systems require editing central assembly. |
| **Liskov substitution** | Weak across execution paths | Direct and dispatcher paths are presented as equivalent but have different guards and observation semantics. |
| **Interface segregation** | Weak at the public facade | Two large barrels export hundreds of unrelated symbols; consumers cannot opt into a narrow facet. |
| **Dependency inversion** | Good in engine boundaries | Architecture check prevents engine imports of runner/tools/persistence; catalog and system options are injected. |
| **DRY** | Weak | Duplicate constants, three round-trip helpers, two grade discount helpers, two rest-paddock functions, duplicated CLI parsers, duplicated provider parse helpers. |
| **KISS** | Weak in configuration aliases | Multiple vocabularies (`observability`/`observabilityLevel`, raw/canonical tool codes, snake/camel args) and partial integration create avoidable branching. |

## Highest-ROI structural refactors

1. **Unify execution paths** (`CS-02`) before adding new tool behavior. This
   removes the highest-risk duplication and makes every other guard change
   single-sourced.
2. **Introduce one system-options factory from the loaded catalog** (see
   `integration_gaps.md`) so engine assembly cannot silently omit equipment,
   supply shocks, or finance programs.
3. **Split the largest action handlers and system closures** (`CS-01`) behind
   action tables and named phase helpers.
4. **Centralize constants and helper semantics** (`CS-03`, `CS-04`).
5. **Replace the manual public barrels** (`CS-05`) with facet modules and a
   generated manifest.
