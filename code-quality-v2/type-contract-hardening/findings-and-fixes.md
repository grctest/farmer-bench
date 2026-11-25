# Findings and fixes — type-contract hardening (v2)

Severity-ranked, source-verified findings from an **analysis-only** audit against
`code-quality-prompts/10-type-contract-hardening.md` and the current strictness
model in `lat.md/design-decisions.md`, `lat.md/testing.md`,
`lat.md/error-model.md`, `lat.md/public-api.md`, and `lat.md/core-primitives.md`.

**No repository file was changed.** Every "Fix" below is a PROPOSED text-only
change for a later, separate implementation request. No `bun`, test, type-check,
lint, benchmark, coverage, or other command-based validation was run (operator
instruction); see [`step-6-validation.md`](step-6-validation.md). All evidence is
a `file:line` citation from a direct read/search of current source.

Prior audit output under `code-quality/type-contract-hardening/` was consulted
only as a light cross-check. Every finding here was re-derived from current
source; the "Verified-fixed controls" section records where current code has
drifted ahead of the prior report.

## Summary table — in-scope findings

| ID | Severity | Finding | Scope | Step |
|---|---|---|---|---|
| TCH-01 | **High** | 34 inline reimplementations of the "single audited" `errorMessage` extraction | in scope | 3 |
| TCH-02 | **High** | 156 of 522 test files lack a top-level `Compile-time type contracts` block; 15 import `expect-type` without one | in scope | 5 |
| TCH-03 | **Medium-High** | Tool-envelope factory still uses two field-level casts (`ok` is a `boolean` parameter) | in scope | 4 |
| TCH-04 | **Medium** | ~49 non-null assertions and 98 `as unknown as` fixture casts in tests, concentrated in unguarded suites | in scope | 1, 2, 5 |
| TCH-05 | **Medium** | Open-bag `as unknown as Record` double-casts instead of a shared guarded view | in scope | 2 |
| TCH-06 | **Medium** | 70 `as Record<string, unknown>` casts; 3 unguarded casts on `ToolInvocationResult.data` spread into agent-visible payloads | in scope | 2 |
| TCH-07 | **Medium** | 19 `as keyof typeof …` lookups assert closed-key membership instead of narrowing | in scope | 2 |
| TCH-08 | **Low** | Two `(typeof contracts)[number]` double-casts precede their status guard | in scope | 2, 4 |
| TCH-09 | **Low** | Caught-value property casts remain at `providers/types.ts:142,180` | in scope | 3 |
| TCH-10 | **Low** | Redundant literal casts and open-option-bag casts in dispatcher/CLI | in scope | 2, 4 |
| TCH-11 | **Info** | Strong controls already present — preserve, do not weaken | in scope | 1, 4, 5 |
| TCH-12 | **Info** | Command-based validation intentionally skipped per operator instruction | in scope | 6 |

**Critical: none.** The prior high-severity runtime hazard (a caught non-`Error`
cast to `Error`, yielding `undefined` in `ToolEnvelope.data`) is fixed in current
source; see "Verified-fixed controls" below.

---

## TCH-01

**Severity: High — 34 inline reimplementations of `errorMessage`.**

- **Evidence:** `src/farmbench/core/errors.ts:172-180` defines the one audited
  `unknown`→`string` extraction and its doc at `:173-176` says "never cast a
  caught value to `Error` at a call site"; `lat.md/error-model.md:43` says a
  thrown non-`Error` "never becomes `undefined`."
  The same ternary is duplicated at 34 call sites (35 matches including the
  canonical definition at `errors.ts:179`):
  `cli.ts:243`; `cli/commands/verify-run.ts:32`; `cli/commands/timeline.ts:58`;
  `providers/types.ts:139`; `providers/session.ts:284,401,442,452,639,695,713`;
  `providers/ollama.ts:197`; `season/cli.ts:234,244,262`;
  `season/attempt.ts:109,197`; `season/orchestration.ts:290,377,531`;
  `engine/compliance.ts:290`; `engine/crop-operations.ts:611`;
  `engine/crop-zone-commit.ts:282,374,481,515`;
  `engine/spatial/grid-tick.ts:1000`;
  `tools/registry/field-work.ts:889`;
  `validity/capabilities.ts:151`; `validity/engine-exploits.ts:65`;
  `validity/metamorphic.ts:244`; `validity/methodology.ts:177,201`;
  `validity/nightly-harness.ts:217`.
- **Effect:** Behavior is currently identical, so this is a coupling risk rather
  than a live bug: a future change to the audited extraction (redaction, new
  thrown shape) would silently miss 34 sites, and the design doc's "single
  audited" claim is false at source level.
- **Proposed fix (per site, text only):**
  - Before (`providers/types.ts:138-140`):
    ```ts
    const message = redactProviderText(
      error instanceof Error ? error.message : String(error),
    );
    ```
  - After:
    ```ts
    const message = redactProviderText(errorMessage(error));
    ```
  - Add `import { errorMessage } from '../core/errors.ts';` (adjust relative
    depth per file) where absent. For `season/attempt.ts:109` use
    `errorMessage(cause)`; for `:197` use `errorMessage(error)`.
  - **Do not** change `core/errors.ts:172-203` or `tools/tool-codes.ts:665-679`.
- **Verification to add (text):** a test that throws a non-`Error` through a tool
  handler and asserts `ToolEnvelope.data.message` is the string form, not
  `undefined`; none exists in `tests/unit/tools/` today.

## TCH-02

**Severity: High — 156 of 522 test files lack the top-level contract block.**

- **Evidence:** direct comparison of `find tests -name '*.ts'` (522) against
  files containing the canonical header (366) leaves **156** unguarded `.test.ts`
  files. Fifteen of them import `expect-type` without the header:
  `tests/unit/engine/calibrated-{agronomy,finance,livestock,manure,weather}.test.ts`,
  `enterprise-scope.test.ts`, `owner-lifecycle.test.ts`,
  `p2-observation-market-paths.test.ts`, `tier0-season-crash-fixes.test.ts`,
  `w2-soil-water-nutrient-physics.test.ts`, `wave-a-night-passes.test.ts`,
  `tests/unit/runner/parcel-transfers.test.ts`, `tests/unit/tools/crew-hint.test.ts`,
  `tests/unit/tools/season-manifest.test.ts`, `tests/unit/w1-buy-livestock.test.ts`.
  Two of those fifteen have guards only inside a test body:
  `p2-observation-market-paths.test.ts:70` (visible within `:33-71`) and
  `tier0-season-crash-fixes.test.ts:214-216`. (An in-body exact guard at
  `tests/unit/providers/provider-paths.test.ts:225` exists, but that file also has
  a top-level block at `:529-536`, so it is not among the 156.)
  `lat.md/testing.md:37-41` requires every suite's block as **top-level**
  statements. Canonical shape verified at `tests/golden/core.test.ts:33-37`.
- **Effect:** an import that silently becomes `any` in any of these suites is not
  caught by that file's own guard — the exact failure mode this hardening
  targets. Risk is highest where TCH-04's non-null assertions/double-casts also
  suppress the compiler.
- **Proposed fix (text):** for all 156 files append, after the last `describe`:
  ```ts
  // Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
  expectTypeOf(<each src/farmbench import>).not.toBeAny();
  ```
  First hoist the in-body guards at the two cited files to top level. Priority:
  `v3-*`/`p0-*` integrity suites → `agent-readiness-*` cross-file suites → rest.
  Add the exact pins listed in TCH-11 / `step-5 §5.4`.

## TCH-03

**Severity: Medium-High — envelope factory materializes the union via casts.**

- **Evidence:** `src/farmbench/runner/dispatcher.ts:584-619`:
  ```ts
  function envelope<TData>(session, ok: boolean, code: string, data: TData): ToolEnvelope<TData> {
    ...
    return ok
      ? { ok: true, ...fields }
      : { ok: false, ...fields, data: data as TData & ToolFailureData }; // :618
  }
  ```
  Second cast at `:854-859`:
  `{ ...result, data: data as ToolFailureData }` in the failed reprojection arm.
  `ToolEnvelope` is the documented discriminated union (`:333-338`) with
  predicates at `:341-352` (`lat.md/public-api.md:13-17`).
- **Effect:** the whole-object assertion present at the prior audit is gone
  (comment `:580-583`), but `ok` is a `boolean` parameter rather than a
  discriminant at construction time, so TypeScript cannot verify either arm.
  Every tool response passes through these casts; a field added to only one arm
  could compile here and diverge at runtime.
- **Proposed fix (text):**
  - Overload `envelope` on `ok: true` and `ok: false`, with literal-keyed return
    types, so each return arm is checked without `:618`.
  - `rejectedToolEnvelope` (`:629-639`) always passes `false` — call the failed
    overload directly.
  - Type `boundToolResultData` per arm (or narrow on `result.ok` at `:854-859`)
    so `:859` needs no cast.
  - **Runtime-neutral requirement:** golden/no-op hashes and
    `bun run reference:check` must be unchanged after implementation.

## TCH-04

**Severity: Medium — test-side non-null assertions and fixture double-casts.**

- **Evidence:** ~49 non-null assertions across eight suites:
  `tests/unit/engine/sprayer-hygiene.test.ts:105,108,131,134,161,164,286,289,312,315`
  (`hygieneFor(clean)!.machines[0]!`);
  `wave-i-certifications-programs.test.ts:54,57,59,178,186,267,276,290,336,350,361`;
  `p2-observation-market-paths.test.ts:58,60,135,139,149,185`;
  `v3-crossfile-impl.test.ts:52,82,117,124,155` (`entry!.tool`);
  `v3-crossfile-impl2.test.ts:49,55,57,63,77,202`;
  `v3-finance-wiring.test.ts:139,148,311`;
  `agent-readiness-wave-f.test.ts:145,165,166,237`;
  `agent-readiness-v2-p2-crossfile.test.ts:201`.
  Additionally 98 `as unknown as` occurrences across 64 test files (e.g.
  `tests/unit/engine/apiary-hive-management.test.ts:429`
  `{ cropId: 'canola' } as unknown as CropStand`).
- **Effect:** test-only, but suppresses compiler checks precisely where TCH-02
  leaves suites unguarded; an absent lookup becomes a confusing `undefined`
  failure and a double-cast fixture can hide a schema change.
- **Proposed fix (text):** use `core/first.ts#firstOrThrow`
  (`lat.md/core-primitives.md:35`) for `fields[0]!` / `.machines[0]!`; replace
  `.find(...)!` with an explicit guard that throws with the missing key; replace
  `as unknown as CropStand`-style fixtures with typed builders where one exists,
  otherwise add a comment explaining the deliberate partial fixture. Keep the
  single `@ts-expect-error` at `tests/unit/core/ids.test.ts:33` (valid negative
  contract).

## TCH-05

**Severity: Medium — open-bag double-casts instead of a guarded view.**

- **Evidence:**
  - `src/farmbench/engine/profit-opportunities.ts:534` —
    `const extended = state.extendedSystems as unknown as Record<string, unknown>;`
    then `(extended['aquaculture'] as { ponds?: readonly unknown[] } | undefined)?.ponds?.length` at `:539-540`.
  - `src/farmbench/tools/registry/markets-tool-sell-spot.ts:66,76` —
    `state as unknown as Record<string, unknown>` and
    `state.extendedSystems as unknown as …`; at `:70-72` and `:82-84` a
    `typeof === 'object'` check is followed by another cast.
  - `src/farmbench/runner/run-provenance.ts:80` —
    `(state as unknown as Record<string, unknown>)[STATE_PROVENANCE_KEY]`
    (non-enumerable out-of-band seam declared at `:63`).
  - Contrast the correct pattern: `tools/registry-types.ts:128-133` `asRecord`,
    used with bracket access at `dispatcher.ts:179-181` and elsewhere.
- **Effect:** double casts suppress the structural check open bags need; a
  renamed nested field still compiles.
- **Proposed fix (text):** introduce/share an `isRecord(value: unknown): value is
  Record<string, unknown>` guard in a dependency-free leaf (consistent with
  `lat.md/design-decisions.md:55-59`), use it at
  `markets-tool-sell-spot.ts:70-72,82-84` so bracket access needs no cast, and add
  a typed view helper for `extendedSystems` used at
  `profit-opportunities.ts:534` and `markets-tool-sell-spot.ts:76`. For
  `run-provenance.ts:80`, replace the double cast with a guarded read of the seam
  while keeping `isRunProvenance` (`:66-76`) as the validator.
- **Do not touch:** `runner/results.ts:429-432` and `engine/state/canonical.ts:65`
  (documented audited assertion points with runtime guards).

## TCH-06

**Severity: Medium — `as Record<string, unknown>` casts without a shared guard.**

- **Evidence:** 70 `as Record<string, unknown>` casts in `src/` (up from 64 at the
  prior audit). Most are preceded by a `typeof === 'object'` check, but three
  cast a loosely typed `ToolInvocationResult.data` with **no** preceding guard
  and spread it into an agent-visible payload:
  - `src/farmbench/tools/registry/inputs.ts:208-215` —
    `...(refugeGate.data as Record<string, unknown>)`
  - `src/farmbench/engine/input-market.ts:535-543` —
    `...(refugeGate.data as Record<string, unknown>)`
  - `src/farmbench/tools/registry/market-channels.ts:433-438` —
    `const soldData = sold.data as Record<string, unknown>;` then
    `typeof soldData['revenueCents'] === 'number'`.
  - The preferred pattern already exists: `tools/registry-work-orders.ts:1360,1376,1522`
    use `asRecord(created.data)` / `asRecord(activated.data)`.
- **Effect:** the asserted shape is trusted without proof; a change in the
  helper's `data` payload compiles but mis-reports to the agent.
- **Proposed fix (text):** replace the three casts with `asRecord(refugeGate.data)`
  / `asRecord(sold.data)` (importing `asRecord` from `tools/registry-types.ts`),
  and generally migrate `typeof === 'object'` + cast sites to the shared
  `isRecord` guard from TCH-05. Land as a mechanical change with `cycles` and
  `types` gates.

## TCH-07

**Severity: Medium — closed-key membership asserted by cast.**

- **Evidence:** 19 `as keyof typeof …` lookups. Representative:
  - `src/farmbench/engine/sprayer-hygiene.ts:26-27` —
    `productMode(productId: string)` returns
    `PRODUCT_MODE[productId as keyof typeof PRODUCT_MODE]` against the closed
    table at `:17-23`; the signature accepts any `string`.
  - `src/farmbench/validity/performance.ts:521-526` —
    `baseline.expectedP95Ms[sample.label as keyof typeof baseline.expectedP95Ms]`
    with `if (expected === undefined) continue;` at `:526`.
  - `src/farmbench/runner/dispatcher.ts:1049-1054` —
    `OWNER_RECOVERY_DAYS[severity as keyof typeof OWNER_RECOVERY_DAYS]`.
  - Others: `tools/registry/{intercropping.ts:138,observability.ts:1277,shop.ts:66,perennial-blocks.ts:37,301,317}`,
    `engine/{calibrated-finance.ts:357,crop-zones.ts:1311,fsa.ts:78,observe-alerts.ts:714,721,manure-application.ts:321-322,livestock-reportable.ts:72}`.
- **Effect:** no runtime bug (each tolerates `undefined`), but the closed key set
  is asserted rather than checked at compile time, contrary to
  `lat.md/design-decisions.md:66`.
- **Proposed fix (text):** type the input parameter as `keyof typeof TABLE`
  (or a named union) where callers can be narrowed at the boundary; otherwise
  add a membership helper
  `function hasKey<T extends object>(t: T, k: string): k is keyof T` used before
  indexing, replacing the cast. Apply first to `sprayer-hygiene.ts:27` and
  `performance.ts:524` (pure functions, low risk), then the dispatcher site.

## TCH-08

**Severity: Low — union member double-cast precedes the guard.**

- **Evidence:** `src/farmbench/tools/registry/advanced-systems.ts:1129-1133` —
  ```ts
  const cancelled = { ...contract, ...cancelledForwardTerms({}) }
    as unknown as (typeof contracts)[number];
  if (!isExcusedContractStatus(cancelled.status)) { ... }
  ```
  and `:1233-1237` with `relievedForwardTerms({})` / `relieved`. The `map` at
  `:1150-1152` / `:1252` consumes the asserted member.
- **Effect:** the status proof arrives after the cast, so the compiler cannot
  verify the mapped array element type.
- **Proposed fix (text):** construct the object as the concrete excused variant
  (or call `isExcusedContractStatus` on the uncast spread and narrow) so no
  `as unknown as` is needed at `:1132`/`:1236`. Keep runtime values identical.

## TCH-09

**Severity: Low — caught-value property casts remain in provider classification.**

- **Evidence:** `src/farmbench/providers/types.ts:142` —
  `const status = (error as { status?: unknown })?.status;` and `:180` —
  `const code = (error as { code?: unknown })?.code;`. The same file guards
  correctly in `readRetryAfterMs` at `:109-120`.
- **Effect:** asserts shape rather than proving it; low risk because the values
  are only read into `typeof` checks at `:143`, `:181`.
- **Proposed fix (text):** add `readErrorField(error: unknown, key: string):
  unknown` built on the `:110` object guard and use it at both lines; also apply
  TCH-01 at `:139`.

## TCH-10

**Severity: Low — redundant literal casts and open-option-bag casts.**

- **Evidence:**
  - `src/farmbench/runner/dispatcher.ts:1115-1118` —
    `isKnownToolCode('NO_CREW') ? ('NO_CREW' as ToolResultCode) : 'PHASE_NOT_ALLOWED'`.
    `'NO_CREW'` is registered at `tools/tool-codes.ts:257` and
    `isKnownToolCode` is now a predicate (`:629`), so the cast is redundant.
  - `dispatcher.ts:1228-1230` — same for `'NOT_IN_REFLECTION'`
    (registered at `tool-codes.ts:256`).
  - `dispatcher.ts:1356-1359` — `(args as { id?: unknown })?.id === 'bait-lease'`;
    `:1424-1429` — `(args as Record<string, unknown>)['reflect'] === true`
    (a nearby `Object.hasOwn` guard exists).
  - `src/farmbench/cli/args.ts:27-31` returns `Record<string, string | number>`;
    consumers cast: `cli/commands/run.ts:183-210,248` and
    `cli/commands/smoke.ts:39` (`parsed['seed'] as string | undefined`).
- **Proposed fix (text):** bind typed constants
  `const NO_CREW_CODE: ToolResultCode = 'NO_CREW'` and
  `const NOT_IN_REFLECTION_CODE: ToolResultCode = 'NOT_IN_REFLECTION'` (keep the
  runtime guards); use `asRecord(args)['id']` / `['reflect']` at the dispatcher
  sites; add `stringOption(values, key)` / `numberOption(values, key)` typed
  accessors in `cli/args.ts` using `typeof` checks and use them at the CLI sites.

## TCH-11

**Severity: Info — controls already in place (preserve; do not regress).**

Verified-fixed controls and current strong points (each re-read this audit):

- **Zero `any` types** in `src/`, `tests/`, `scripts/`; all `any` matches are
  English prose in comments (e.g. `src/farmbench/core/canonical.ts:174`).
- **Zero `@ts-ignore` / `@ts-nocheck`**; one deliberate `@ts-expect-error` at
  `tests/unit/core/ids.test.ts:33`.
- **Zero non-null assertions and zero caught-`Error` casts in `src/`**; the prior
  F-01 sites now use `errorMessage`:
  `tools/registry/disaster-aid.ts:2,157`; `infrastructure.ts:2,111,151,197`;
  `operations.ts:2,606`.
- **Result-code seam fixed:** `isKnownToolCode` is a predicate
  (`tools/tool-codes.ts:629-637`) and `requireToolResultCode` returns `code`
  without a cast (`:605-610`); prior F-03 resolved.
- **Closed context field fixed:** `TickSystemContext.seed` is `string | undefined`
  (`engine/tick.ts:52`), not `unknown`; prior F-07 resolved.
- **Exact pins present:** `Money` (`tests/unit/core/money.test.ts:73`),
  `DAYS_PER_CROP_YEAR` as `<365>` (`calendar.test.ts:100`),
  `BUSHEL_WEIGHT_POUNDS.corn` as `<56>` (`units.test.ts:103`), `RNGStream`
  (`rng.test.ts:106-111`), `HarnessError.code` (`errors.test.ts:98`), tool
  boundary (`boundary.test.ts:375-404`).
- **366 contract blocks** already present; audited assertion points at
  `runner/results.ts:429-432` and `engine/state/canonical.ts:65`.
- **No fix proposed.** These are the guarantees the other fixes must preserve;
  do not loosen a closed union, an `as const`, or `tsconfig.json`.

## TCH-12

**Severity: Info — validation intentionally skipped.**

Command-based validation (`bun`, tests, type-check, lint, benchmarks, coverage,
checkers) was not run per operator instruction; no command output is attached.
All findings are text/source-verified with `file:line` citations. Required
validation at implementation time is listed in
[`step-6-validation.md`](step-6-validation.md) but was **not** performed here.

---

## Out-of-scope blockers / constraints

These are not code findings; they bound what this audit could do and what a
future implementation must respect.

| Blocker | Detail |
|---|---|
| Analysis-only mandate | No source, test, config, `lat.md/`, README, CONTRIBUTING, generated file, or cache was modified. All fixes are text only. |
| No command-based validation | Operator forbids running any validation command; therefore "types/check/tests pass" cannot be asserted here. Treat every fix as unimplemented until an authorized run confirms it. |
| Output root | Earlier audit under `code-quality/type-contract-hardening/` exists and was used only as a light cross-check; this folder is `code-quality-v2/type-contract-hardening/`. Do not write to `code-quality/`. |
| Runtime comparability | TCH-03, TCH-08, and any reordering must preserve golden no-op hashes and `bun run reference:check` (`package.json:32`, `README.md:3`). |
| Architecture/size gates | A shared guard module (TCH-05/TCH-06) must live in a dependency-free leaf and respect the cycle/size checks (`lat.md/design-decisions.md:55-59`, `package.json:21-23`). |
| Scope guardrail (prompt §5) | Do not loosen `tsconfig.json`, weaken tests, or widen a public type (`ToolEnvelope`, `ToolResultCode`) to silence an error. |

## Relationship to prior audit

Confirmed **fixed** since the prior report: F-01 (caught `Error` casts), F-03
(result-code cast), F-07 (`seed?: unknown`), most of F-04 (exact pins added in
`boundary.test.ts`/`errors.test.ts`), most of F-09 (guard-based `in` narrowing),
and the whole-object envelope assertion of F-05.

Still open or **worse** in current source: F-02 → TCH-01 (34 duplicates),
F-04 → TCH-02 (now 156 of 522 files unguarded), F-05 → TCH-03 (two field casts
remain), F-06 → TCH-04 (49 assertions / 98 double-casts), F-08 → TCH-05,
F-10 → TCH-06 (70 casts), F-11/F-12 → TCH-10. Newly surfaced: TCH-07, TCH-08,
TCH-09 (two remaining sites), and the unguarded `ToolInvocationResult.data`
casts in TCH-06.
