# Findings and fixes — type-contract hardening

Severity-ranked, source-verified findings from a read-only audit of FarmBench's
compile-time type contracts against `code-quality-prompts/10-type-contract-hardening.md`
and the strictness model in `lat.md/design-decisions.md#Compile-time strictness`,
`lat.md/testing.md#Type-level contracts`, `lat.md/error-model.md`,
`lat.md/public-api.md`, and `lat.md/core-primitives.md`.

"Source-verified" means each symbol, its current unsafe construct, its intended
contract, and its call sites were read in `src/`, `tests/`, and `lat.md/`.
**No repository file was changed.** Every **Fix** below is a PROPOSED change
(text only) for a later, separate implementation request. No model provider or
seed-dependent CLI command was invoked.

## Summary table

| ID | Severity | Finding | Files / steps |
|---|---|---|---|
| F-01 | **High** | Five tool handlers cast a caught `unknown` to `Error` and read `.message`; a thrown non-`Error` yields `undefined` in `ToolEnvelope.data`, exactly what `errorMessage` exists to prevent. | `tools/registry/{disaster-aid,infrastructure,operations}.ts` · 3 |
| F-02 | **High** | `errorMessage` is documented as "the single audited" converter, yet 34 sites reimplement its `instanceof Error ? … : String(…)` ternary, so the audited seam is not authoritative at source level. | `cli/`, `engine/`, `providers/`, `season/`, `validity/`, `tools/` · 3 |
| F-03 | **High** | `requireToolResultCode` narrows with a `boolean` helper then casts `code as ToolResultCode`; a type predicate would remove the cast with identical runtime behavior. | `tools/tool-codes.ts:529-534`, `:546` · 4 |
| F-04 | **Medium-High** | 98 of 462 unit test files have no `Compile-time type contracts` block; 14 of them import `expect-type` but use it without the canonical top-level block (one guard is inside a test body). | `tests/unit/**` · 5 |
| F-05 | **Medium-High** | `envelope()` builds the `ToolEnvelope` union with one trailing `as ToolEnvelope<TData>`; the conveyor of every tool response relies on a cast where the `ok` discriminant could narrow. | `runner/dispatcher.ts:587-619`, `:859` · 4 |
| F-06 | **Medium** | 48 non-null assertions and 87 `as unknown as` fixture casts in tests, concentrated in suites that also lack contract guards. | `tests/unit/engine/**` · 1,2,5 |
| F-07 | **Medium** | `TickSystemContext.seed?: unknown` is a closed named field typed as open, forcing ~27 call sites to repeat `typeof seed === 'string' ? … : 'farmbench'`. | `engine/tick.ts:41-45` + 27 call sites · 2 |
| F-08 | **Medium** | Open-bag double-casts `as unknown as Record<string, unknown>` in engine/tool code; some already do `typeof === 'object'` then still cast. | `engine/profit-opportunities.ts:534`, `tools/registry/markets-tool-sell-spot.ts:66,76` · 2 |
| F-09 | **Medium** | Caught-value property casts (`.code`, `.status`, `.cause`) bypass `in`-narrowing; two sites already have the guard and then cast redundantly. | `cli/commands/leaderboard.ts`, `persistence/{archive,atomic-write}.ts`, `season/progress.ts`, `providers/types.ts` · 3 |
| F-10 | **Medium** | 64 `as Record<string, unknown>` casts on `typeof === 'object'` values; two local `isRecord` guards exist but are not shared. | `src/farmbench/**`, `engine/memory.ts:180`, `persistence/persisted-json.ts:28` · 2 |
| F-11 | **Low-Medium** | CLI option access casts a `Record<string, string \| number>` bag to `string \| undefined` instead of using typed accessors. | `cli/commands/run.ts:97-119`, `cli/commands/smoke.ts:39` · 2 |
| F-12 | **Low** | Redundant widening/literal casts (`as string`, `as ToolResultCode`, branded ID → `string`) that narrowing or typed constants can remove. | `engine/tick.ts:127`, `runner/dispatcher.ts:1109,1191`, `engine/compliance.ts:762`, `engine/scheduler/work-orders.ts:1287,1300` · 4 |
| F-13 | **Info (env)** | Validation baseline: `types` PASS, `lint` PASS (warnings); full `bun test` crashed Bun and `lat check` is unavailable — environmental, not type-contract failures. | `step-6-validation.md` · 6 |
| F-14 | **Info (works)** | Strong positives: zero `any` types, zero `@ts-ignore`, zero non-null assertions in `src`, 364 contract blocks, exact literal pins, audited assertion points already documented. | all · 1,5,6 |

---

## F-01 — High — caught `unknown` cast to `Error` yields `undefined` messages

- **Evidence:** `src/farmbench/tools/registry/disaster-aid.ts:89-94`:

  ```ts
  } catch (error) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { message: (error as Error).message },
    };
  }
  ```

  Identical constructs at `tools/registry/infrastructure.ts:110`, `:150`
  (`{ assetId, message: (error as Error).message }`), `:196`, and
  `tools/registry/operations.ts:603`. `src/farmbench/core/errors.ts:165-170`
  explicitly instructs "never cast a caught value to `Error` at a call site";
  `lat.md/error-model.md:43` says the single audited conversion "never [lets] a
  thrown non-`Error` ... become `undefined`."
- **Effect:** A handler helper that throws a string, number, or plain object is
  legal JS. The cast produces `undefined`, which flows into
  `ToolFailureData.message` (`runner/dispatcher.ts:319-328`) and out through
  `ToolEnvelope.data`, giving the agent a rejection with no diagnostic — the
  exact runtime failure mode this hardening is meant to eliminate. Sibling
  handlers already do it correctly (`tools/registry/advanced-systems.ts:652,
  954,1094,1354`, `finance.ts:160,187,223,267`, `insurance.ts:192,415,632,750`,
  etc.), so the fix is consistent with the surrounding code.
- **Fix — PROPOSED (per site):**
  - `disaster-aid.ts:93`: `data: { message: errorMessage(error) }`; add
    `import { errorMessage } from '../../core/errors.ts';` (or extend the
    existing import at the top of the file).
  - `infrastructure.ts:110,150,196`: same replacement at all three lines; add
    the `errorMessage` import.
  - `operations.ts:603`: same replacement; add the import.
  - Add a regression test (proposed) that throws a non-`Error` through each
    handler and asserts `envelope.data.message === '<thrown string>'` rather
    than `undefined`. No such test exists in `tests/unit/tools/` today.
  - Do not change `core/errors.ts:171-173` — it is the canonical definition.

## F-02 — High — 34 inline duplications of the audited `errorMessage`

- **Evidence:** `src/farmbench/providers/types.ts:133-135` uses
  `redactProviderText(error instanceof Error ? error.message : String(error))`;
  `src/farmbench/season/attempt.ts:142` uses
  `const message = error instanceof Error ? error.message : String(error);`.
  A grep for `instanceof Error.*\.message.*String\(` found **34** sites outside
  `core/errors.ts`: `cli/commands/timeline.ts:58`,
  `cli/commands/verify-run.ts:32`, `season/cli.ts:234,244,262`,
  `engine/compliance.ts:263`, `engine/crop-operations.ts:611`,
  `engine/crop-zone-commit.ts:211,303,365,397`, `engine/spatial/grid-tick.ts:851`,
  `providers/ollama.ts:197`, `providers/session.ts:272,385,426,436,619,672,690`,
  `providers/types.ts:134`, `season/attempt.ts:106,142`,
  `season/orchestration.ts:290,377,531`, `tools/registry/field-work.ts:923`,
  `tools/registry/scheduler.ts:1087`, `validity/capabilities.ts:151`,
  `validity/engine-exploits.ts:65`, `validity/metamorphic.ts:244`,
  `validity/methodology.ts:177,201`, `validity/nightly-harness.ts:217`.
- **Effect:** Behavior is currently identical, so this is a coupling risk: a
  future change to the audited extraction (e.g. to handle a new thrown shape or
  redact a message) would silently miss 34 call sites. The design doc's "single
  audited" assertion is untrue at source level.
- **Fix — PROPOSED:** Replace each ternary with `errorMessage(error)` (or
  `errorMessage(cause)` at `season/attempt.ts:106`), adding a type-only import
  from `../../core/errors.ts` (relative depth varies) where absent. For the
  local helper at `tools/registry/scheduler.ts:1087`
  (`return error instanceof Error ? error.message : String(error);`), replace
  its body with `return errorMessage(error);` or re-export the canonical helper
  and remove the duplicate. Leave `core/errors.ts:172` and `harnessFaultFrom`
  (`:176-187`) unchanged. Ranked just below F-01 because no current runtime
  bug — the work is consolidation, not correction.

## F-03 — High — result-code narrowing uses a boolean plus a cast

- **Evidence:** `src/farmbench/tools/tool-codes.ts:529-534`:

  ```ts
  export function requireToolResultCode(code: string): ToolResultCode {
    if (!isKnownToolCode(code)) {
      throw new TypeError(`Unregistered tool result code: ${code}`);
    }
    return code as ToolResultCode;
  }
  ```

  `isKnownToolCode` is declared `: boolean` at `:546-554`, so the guard does not
  narrow and the cast is necessary. The function's own doc (`:521-528`) calls it
  the seam that "narrow[s] engine-helper `string` codes to the closed public
  union at one audited point" and promises an unregistered code "fails loudly
  instead of being silently reclassified."
- **Effect:** The closed union `ToolResultCode` (`:47-51`) exists precisely so a
  typo fails at compile time; ending the single narrowing seam in a cast means
  the type system cannot verify that the runtime membership check actually
  covers every union arm. If a new code is added to one tuple but not to
  `isKnownToolCode`, the cast hides the drift until runtime.
- **Fix — PROPOSED:**
  - Change `isKnownToolCode`'s return type at `tool-codes.ts:546` to
    `code is ToolResultCode`. The body already checks every arm (`'OK'`,
    `TOOL_RESULT_CODE_SET`, `BOUNDARY_RESULT_CODE_SET`, canonical codes,
    `ERROR_CODES`), so no runtime change.
  - Delete the cast at `:533`: `return code;`.
  - In `canonicalToolCode` (`:537-543`) and at `:551-552`, replace
    `(CANONICAL_TOOL_ERROR_CODES as readonly string[]).includes(code)` and
    `(ERROR_CODES as readonly string[]).includes(code)` with precomputed
    `ReadonlySet<string>` membership, matching the four sets already built at
    `:494-504`.
  - Add a contract guard (proposed F-04) pinning
    `expectTypeOf(requireToolResultCode).returns.toEqualTypeOf<ToolResultCode>()`.

## F-04 — Medium-High — 98 test files lack compile-time contract blocks

- **Evidence:** `grep -rln "Compile-time type contracts" tests --include='*.ts'`
  → 364; `find tests -name '*.ts'` → 462. The 98 missing files are all under
  `tests/unit/`, including `agent-readiness-crossfile.test.ts`,
  `engine/p0-contracts-integrity.test.ts`, `engine/v3-crossfile-impl.test.ts`,
  `engine/v3-finance-wiring.test.ts`, and `tools/season-manifest.test.ts`.
  Fourteen of them import `expect-type` without the header
  (`engine/calibrated-agronomy.test.ts:3,123-125`,
  `engine/p2-observation-market-paths.test.ts:3,70`, etc.). At
  `p2-observation-market-paths.test.ts:70` the guard is indented inside a test
  body. `lat.md/testing.md:37-41` requires every suite to carry the block as
  top-level statements.
- **Effect:** A dependency import that silently becomes `any` in one of these
  98 suites is not caught by that file's own guard. The risk is highest in the
  fixture-heavy `v3-*` and `p0-*` suites, where F-06's 48 non-null assertions and
  87 double-casts already suppress the compiler.
- **Fix — PROPOSED:** For all 98 files, append a top-level block headed with the
  canonical comment and `expectTypeOf(import).not.toBeAny();` for every
  `src/farmbench/**` import. For the 14 `expect-type` importers, first hoist any
  in-body guards (notably `p2-observation-market-paths.test.ts:70`) to top
  level. Add the exact-contract pins listed in
  [step-5 §5.5](step-5-add-type-guards.md) for `ToolEnvelope`,
  `ToolResultCode`, `requireToolResultCode`, `errorMessage`, `HarnessFault`,
  `TickSystemContext`, and `FinanceNightContext` in the natural suites
  (`tests/unit/tools/boundary.test.ts`, `tests/unit/core/errors.test.ts`, etc.).
  Priority: `p0-*` / `v3-*` integrity suites → `agent-readiness-*` cross-file
  suites → remainder.

## F-05 — Medium-High — tool-envelope factory materializes a union with a cast

- **Evidence:** `src/farmbench/runner/dispatcher.ts:587-619`. The `envelope()`
  factory takes `ok: boolean` (`:589`) and returns
  `… as ToolEnvelope<TData>` at `:619`; the comment at `:581-586` admits "the
  single assertion below ... `ok` is a boolean at construction time but is
  always one literal at runtime." A second cast,
  `data as ToolFailureData` at `:859`, appears in the `result.ok === false`
  branch of the failure-reprojection path. `ToolEnvelope` (`:339-343`) and its
  predicates (`:346-357`) are the documented narrowing mechanism
  (`lat.md/public-api.md:17`).
- **Effect:** Every tool response passes through this cast. Because `ok` is a
  parameter rather than a discriminant at construction time, TypeScript cannot
  verify that the returned object satisfies either union arm; a future field
  added to only one arm would compile here and fail at runtime. The `:859` cast
  similarly bypasses the `ok === false` narrowing.
- **Fix — PROPOSED:** In `envelope()`, compute the common fields once, then
  branch on `ok` and return the two literal branches (`ok: true` / `ok: false`)
  so the discriminant is checked; keep at most the two narrow field-level
  assertions (`data as TData & ToolFailureData` in the failure branch).
  Stronger alternative (separate change): overload `envelope` on `ok: true` vs
  `ok: false` so no cast remains; audit all callers first
  (`rejectedToolEnvelope` at `:630-640` always passes `false`). For `:859`,
  overload `boundToolResultData` so a failed envelope's projected data is typed
  as `ToolFailureData`, removing that cast. Runtime data must be unchanged —
  verify with golden/no-op tests after implementation.

## F-06 — Medium — test-side non-null assertions and fixture double-casts

- **Evidence:** 48 non-null assertions in tests (e.g.
  `tests/unit/engine/sprayer-hygiene.test.ts:105-315` `hygieneFor(clean)!.machines[0]!`;
  `tests/unit/engine/wave-i-certifications-programs.test.ts:54-361` `organic!`,
  `program!`; `tests/unit/engine/v3-crossfile-impl.test.ts:51-150` `entry!.tool`;
  `tests/unit/engine/p2-observation-market-paths.test.ts:58-185`
  `state.reputation!`, `fields[0]!`), plus 87 `as unknown as` fixture casts
  (e.g. `tests/unit/engine/apiary-hive-management.test.ts:429`
  `{ cropId: 'canola' } as unknown as CropStand`). `src/` has zero non-null
  assertions. `core/first.ts#firstOrThrow` is the project's named alternative
  (`lat.md/core-primitives.md:35`).
- **Effect:** These are test-only, so runtime risk is limited to false-positive
  test confidence: an asserted-present lookup that is actually absent becomes a
  confusing `undefined` failure, and a double-cast fixture can hide a schema
  change from the compiler. Several of these files are also in F-04's unguarded
  set, compounding the gap.
- **Fix — PROPOSED:** Replace `fields[0]!` with `firstOrThrow(fields)`; replace
  `.find(...)!` with an explicit guard or a typed helper that throws with the
  missing key; replace `.machines[0]!` with `firstOrThrow(...)`. Replace
  `as unknown as CropStand`-style fixture casts with typed fixture builders
  where one exists, otherwise leave with a comment explaining the deliberate
  partial fixture. Keep the one `@ts-expect-error` at
  `tests/unit/core/ids.test.ts:33` — it is a valid negative type contract.

## F-07 — Medium — closed context field typed `unknown`, narrowing duplicated 27×

- **Evidence:** `src/farmbench/engine/tick.ts:41-45`:

  ```ts
  export interface TickSystemContext extends Readonly<Record<string, unknown>> {
    readonly completedClock: SimClock;
    readonly seed?: unknown;
  }
  ```

  `lat.md/design-decisions.md:66` says closed key sets belong on named fields.
  Yet 27 sites repeat `typeof context.seed === 'string' ? context.seed :
  'farmbench'`: `engine/agronomy.ts:522`, `engine/bees.ts:738`,
  `engine/events.ts:234,570`, `engine/finance-system.ts:89`,
  `engine/labor-system.ts:569`, `engine/livestock.ts:345`,
  `engine/machinery-system.ts:134`, `engine/market-system.ts:128`,
  `engine/scheduler/index.ts:1250`, `engine/supply-shocks.ts:320`,
  `engine/systems.ts:120`, `engine/weather.ts:931`, and the
  `tools/livestock/registry-livestock-*` / `tools/registry/*` handlers
  (e.g. `registry-livestock-bees-actions.ts:1310`). Contrast
  `runner/observability.ts:360,390`, whose context has a required `seed:
  string` and uses it directly.
- **Effect:** `unknown` on a named, closed field defeats the purpose of naming
  it: every consumer must re-derive the same narrowing and default, and a typo
  in one fallback (e.g. a different default string) would change deterministic
  draws without any type error.
- **Fix — PROPOSED:** Type the field as `readonly seed?: string` on
  `TickSystemContext`. Audit the construction at `engine/tick.ts:83-86`
  (`...context` spread) to confirm callers supply a string, then introduce one
  accessor (e.g. `systemSeed(context): string` returning `context.seed ??
  'farmbench'`) in a leaf module and replace the 27 ternaries with calls to it.
  This is a type tightening plus de-duplication; the default value and draw
  behavior must remain bit-identical (golden seeds 1, 7, 42).

## F-08 — Medium — open-bag double-casts instead of a typed view/guard

- **Evidence:** `src/farmbench/engine/profit-opportunities.ts:534`
  `const extended = state.extendedSystems as unknown as Record<string, unknown>;`
  (then `(extended['aquaculture'] as { ponds?: readonly unknown[] } | undefined)?.ponds?.length`
  at `:539-540`). `src/farmbench/tools/registry/markets-tool-sell-spot.ts:66,76`
  double-cast `state` and `state.extendedSystems`, then at `:70-72` and
  `:82-84` check `typeof … === 'object'` and still cast with
  `(rootLogistics as Record<string, unknown>)`. By contrast
  `runner/results.ts:419` and `engine/state/canonical.ts:65` are *audited*
  assertion points with runtime guards (`:408-415` and decode-then-validate)
  and must be kept.
- **Effect:** Double casts suppress exactly the structural checking the open
  bag needs; a nested field renamed from `enforceDelivery` would still compile
  at `:72,84`. The repeated `typeof`+cast pattern is a de facto type guard that
  is not expressed as one.
- **Fix — PROPOSED:** Introduce (or share) a `isRecord(value: unknown): value is
  Record<string, unknown>` guard (see F-10) and use it at `markets-tool-sell-spot.ts:70-72,82-84`
  so bracket access needs no cast. For `extendedSystems`, add a single typed
  view helper returning `Record<string, unknown> | undefined` and use it in
  `profit-opportunities.ts:534` and `markets-tool-sell-spot.ts:76`. Do **not**
  touch `runner/results.ts:419` or `engine/state/canonical.ts:65`.

## F-09 — Medium — caught-value property casts bypass `in`-narrowing

- **Evidence and per-site fix:**
  - `src/farmbench/cli/commands/leaderboard.ts:9-14` — already checks
    `typeof error !== 'object'` at `:10`, then casts
    `(error as { code?: unknown }).code` (`:11`) and
    `(error as { cause?: unknown }).cause` (`:13`). Proposed: use `'code' in
    error` / `'cause' in error` and read the properties directly; keep the
    recursion at `:14`.
  - `src/farmbench/persistence/archive.ts:116,122` —
    `(error as { code?: string }).code === 'SQLITE_NOTADB'`. Proposed: one
    `errorCode(error): string | undefined` helper using `typeof === 'object' &&
    'code' in error && typeof error.code === 'string'`, reused at both lines.
  - `src/farmbench/persistence/archive.ts:287-290` —
    `error instanceof Error && 'code' in error && (error as NodeJS.ErrnoException).code === 'EEXIST'`.
    The `in` check already narrows; proposed: drop the cast and compare
    `error.code`.
  - `src/farmbench/persistence/atomic-write.ts:66` — same `EEXIST` cast; use
    the `errorCode` helper.
  - `src/farmbench/season/progress.ts:68-72` — same `ENOENT` redundant cast;
    drop it.
  - `src/farmbench/providers/types.ts:137,175` —
    `(error as { status?: unknown })?.status` and
    `(error as { code?: unknown })?.code`; `readRetryAfterMs` at `:105-110`
    already demonstrates the object guard. Proposed: shared
    `readErrorField(error, key)` using that guard; also apply F-02 at `:134`.
- **Effect:** These casts assert shape rather than prove it. Two sites
  (`archive.ts:289`, `progress.ts:71`) are plainly redundant because an `in`
  guard is already present — the compiler is being told something it already
  knows.
- **Fix:** as listed per site above. No runtime behavior changes; `errorCode`
  should return `undefined` for non-objects exactly as the current comparisons
  implicitly do.

## F-10 — Medium — 64 `as Record<string, unknown>` casts; local guards not shared

- **Evidence:** `grep -rEn "as Record<string, unknown>" src --include='*.ts'`
  → 64 sites, e.g. `markets-tool-sell-spot.ts:72,84`,
  `dispatcher.ts:1358`, `providers/types.ts:108,116`. Two identical type guards
  exist locally but are not reusable:
  `src/farmbench/engine/memory.ts:180`
  `function isRecord(value: unknown): value is Record<string, unknown>` and
  `src/farmbench/persistence/persisted-json.ts:28` with the same signature.
  Open-bag tool inputs are also cast to arrays:
  `tools/registry/advanced-systems.ts:1305,1440`,
  `finance-credit.ts:355`, `logistics.ts:1221,1225`,
  `programs.ts:705,941,972` (`as unknown[]`).
- **Effect:** The same `unknown`-to-record proof is reimplemented by cast at 64
  sites and by guard twice; a bug in one cast site is invisible to the others.
  This is the open-bag half of the strictness model (`lat.md/design-decisions.md:66`).
- **Fix — PROPOSED:** Extract a shared `isRecord` (and, where needed,
  `isUnknownArray`) into a leaf module consistent with the cycle-free graph
  (`lat.md/design-decisions.md#Cycle-free module graph`), have `memory.ts:180`
  and `persisted-json.ts:28` import it, and replace the 64 casts with guard +
  bracket access. For `as unknown[]` tool inputs, guard the elements with
  `isRecord` before reading fields. Because this touches many files, land it as
  a dedicated mechanical change with `bun run cycles` and `bun run types`.

## F-11 — Low-Medium — CLI option bags cast instead of guarded

- **Evidence:** `src/farmbench/cli/args.ts:27-31` returns
  `Record<string, string | number>`. Consumers cast the indexed value:
  `cli/commands/run.ts:97,98,103,113,114,115,119,157`
  (`parsed['provider'] as string | undefined`, `(parsed['years'] as number | undefined) ?? 1`,
  etc.) and `cli/commands/smoke.ts:39` (`(parsed['seed'] as string | undefined) ?? '1'`).
- **Effect:** The spec table at `args.ts:32-49` is what actually determines each
  option's type; the casts assert it without checking. Changing a flag's type
  in the spec would compile here and mis-parse at runtime.
- **Fix — PROPOSED:** Add typed accessors in `cli/args.ts`, e.g.
  `stringOption(values, key): string | undefined` and
  `numberOption(values, key): number | undefined`, implemented with `typeof`
  checks, and use them at the cited call sites. This keeps the open bag in
  bracket form and moves the assertion into one audited helper.

## F-12 — Low — redundant widening and literal casts

| Site | Current | Proposed |
|---|---|---|
| `engine/tick.ts:127` | `(system.name as string) === 'clock'` — widens `Exclude<TickSystemName, 'clock'>` to `string` for a defensive comparison. | `String(system.name) === 'clock'` (same runtime result, no cast); keep the `SYSTEM_INDEX.get` guard at `:126` as primary. |
| `runner/dispatcher.ts:1109` | `isKnownToolCode('NO_CREW') ? ('NO_CREW' as ToolResultCode) : 'PHASE_NOT_ALLOWED'` | Keep the runtime guard; bind `const NO_CREW_CODE: ToolResultCode = 'NO_CREW';` (registered at `tool-codes.ts:259`) and use it. F-03's predicate narrows the guard expression. |
| `runner/dispatcher.ts:1191` | same pattern for `'NOT_IN_REFLECTION'` (registered at `tool-codes.ts:79`) | Same typed-constant treatment; do not remove the guard. |
| `engine/compliance.ts:762` | `(entry.kind as string) === 'spray_stop_breach'` | Compare against the closed `kind` literal type / typed predicate. |
| `engine/scheduler/work-orders.ts:1287,1300` | `order.machineId as string`, `order.operatorId as string` | Preserve the branded ID types (`core/ids.ts`) in the mapped type instead of widening to `string`. |

**Effect:** None can produce `undefined`; they are completeness items for the
"replace casts with narrowing" sweep. Do not let these changes remove runtime
guards — several are deliberately defensive.

## F-13 — Info (environment) — validation baseline

- **Evidence:** Captured in [step-6](step-6-validation.md).
  `bun run types` → `tsc --noEmit`, exit 0. `bun run lint` → "Checked 1183
  files ... Found 295 warnings. Found 1 info.", exit 0. Focused 5-file
  `bun test` → 36 pass / 0 fail / 1908 assertions, exit 0. Full `bun test`:
  Run A showed `tests/unit/core/rng.test.ts:61` `Expected: 0 / Received: null`
  (subprocess `child.status` in sandbox) and a 5,000 ms timeout in
  `tests/unit/engine/grid-tick-wiring.test.ts`; Run B crashed Bun with
  `panic(main thread): abort() called`, exit 134. `lat` CLI is absent
  (`lat: command not found`); the Lat MCP `lat_check` tool returned `Check
  failed` with no detail.
- **Effect:** No validation failure is attributable to the audit, which wrote
  only Markdown. The full-suite crash means a post-implementation run must be
  done in a healthy environment before merging any F-01…F-12 change.
- **Fix — PROPOSED (process, not code):** After implementation, run
  `bun run types`, `bun run lint`, `bun run check`, and `bun test` in an
  environment with a working `lat` CLI and a stable Bun runtime; treat the
  RNG cross-process and per-test-timeout failures as known sandbox artifacts
  and confirm they disappear there.

## F-14 — Info (works) — controls already in place (do not regress)

- **Evidence:** zero `any` type usages in `src/`, `tests/`, `scripts/` (all 107
  `src` matches are the English word or identifiers like `anyCrop`);
  zero `@ts-ignore`; zero non-null assertions in `src`; one intentional
  `@ts-expect-error` (`tests/unit/core/ids.test.ts:33`); 647 `as const`
  literal freezes; 364/462 test files carry contract blocks; exact pins for
  `Money` (`tests/unit/core/money.test.ts:73`), `DAYS_PER_CROP_YEAR` as `<365>`
  (`calendar.test.ts:100`), `BUSHEL_WEIGHT_POUNDS.corn` as `<56>`
  (`units.test.ts:103`), and `RNGStream` (`rng.test.ts:69`); documented audited
  assertion points at `runner/results.ts:408-420` and
  `engine/state/canonical.ts:65`; `ToolEnvelope` predicates at
  `dispatcher.ts:346-357`; closed `ToolResultCode` at `tool-codes.ts:47-51`.
- **Effect:** These are the controls the proposed fixes must preserve. A
  regression that introduces `any`, loosens a `as const`, or widens a closed
  union would be caught by the type gate or the contract blocks.
- **Fix — none.** No change proposed; recorded so the fixes above are applied
  without weakening these existing guarantees.
