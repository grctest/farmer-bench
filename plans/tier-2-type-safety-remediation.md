# Tier 2 — Type-Safety & Code-Correctness Remediation

**Status:** proposed plan, not implemented.
**Scope:** the four workstreams of "Tier 2" from the quality review:

1. Enable the missing strict TypeScript flags and fix the fallout.
2. Eliminate unguarded `(error as Error).message` casts in catch blocks.
3. Tighten the public tool-result boundary (`ToolResultCode`, `ToolEnvelope`).
4. Review and remove production `as unknown as` / `as unknown` casts at trust boundaries.

This document is deliberately kept **outside** `lat.md/`. Per `AGENTS.md`, `lat.md/` is a snapshot of *implemented* state; proposals and future work stay out until the work is landed. At implementation time, the sections that describe new behavior should be folded into `lat.md/error-model.md`, `lat.md/public-api.md`, and `lat.md/tool-plumbing.md`, with `[[...]]` links to the exact source symbols named below.

---

## 1. How these findings were established

Everything below is grounded in the current checkout, not in generic advice. Two methods were used:

- **Authoritative compiler measurement.** The repository compiler (`./node_modules/.bin/tsc`, TypeScript 6.0.3) was run with `tsconfig.json` settings plus each candidate flag on the CLI. `tsconfig.json` already sets `noEmit: true`, so these runs were read-only. This produces exact error counts, not estimates.
- **Full-source reads with symbol-level references.** Every helper, type, and call site named here was read directly. File:line references point at the current tree and will drift as edits land; re-run the searches when executing.

Where a proposed fix was itself verified with the compiler, that is stated explicitly ("verified: 0 diagnostics"). Where a design choice is a judgment call, it is labelled **Decision** with the alternatives and rationale.

### Baseline measurement results

| Candidate flag | Compiler result |
|---|---|
| `noImplicitReturns` | **0 errors** — already satisfied |
| `noUnusedLocals` + `noUnusedParameters` | **3 errors** — all `_`-prefixed, all already tolerated by Biome |
| `noPropertyAccessFromIndexSignature` | **1,360 errors (TS4111) across 92 files** — large migration |
| `useUnknownInCatchVariables` | already effectively **on** via `strict: true`; not a gap |
| `allowUnreachableCode` / `allowUnusedLabels` | unset, which defaults to `false` (safe); not a gap |

### What is already strong — do not redo this

The following were audited and found clean. Any remediation plan that spends effort here is wasted:

- **Zero** explicit `any` annotations, zero `as any`, zero `@ts-ignore`, zero `@ts-nocheck`, zero `biome-ignore` / lint suppressions, zero non-null assertions (`!`).
- Exactly **one** `@ts-expect-error` (`tests/unit/core/ids.test.ts:33`), a legitimate negative type test with a message and paired `expectTypeOf().not.toBeAny()` contracts.
- Branded IDs and Money are consistent (`core/ids.ts:18-48`, `core/money.ts:2-6`).
- The `as const` + `[number]` closed-literal-union pattern is used consistently (787 `as const` uses), including `ERROR_CODES` → `ErrorCode` and `ERROR_MESSAGES: Record<ErrorCode, string>` (`core/errors.ts:14-60`).
- `harnessFaultFrom` (`core/errors.ts:165-177`) already narrows `unknown` correctly with `instanceof Error`.

---

## 2. Workstream summary and recommended ordering

| # | Workstream | Risk | Churn | Compiler-measured scope | Suggested order |
|---|---|---|---|---|---|
| 1a | `noImplicitReturns` | none | 1 line | 0 errors | First |
| 1b | `noUnusedLocals` / `noUnusedParameters` | low | ~4 lines | 3 errors | First |
| 2 | `errorMessage()` + 30 cast sites | low | 30 sites + 1 helper | 30 production casts | First (parallel) |
| 4a | `dry-run` / Ajv / no-op cast cleanup | low | ~10 lines | 3 files + 6 no-ops | First (parallel) |
| 4b | Sealed-record v1/v2 view | **high** (bytes/hashes/API) | 2 sites + types | 2 double casts | After explicit decision |
| 3a | `ToolResultCode` type-only tightening | medium | 1 file | ~220 codes must be preserved | Second |
| 3b | `ToolEnvelope` discriminated union | medium/high | ~15 src files | 220 codes, 7 src casts | Third |
| 1c | `noPropertyAccessFromIndexSignature` | high | 92 files | 1,360 errors | Long-running; ratchet first |

Ordering rationale: do the **free and low-risk** items first because they land quickly and establish the helper/type infrastructure the later items reuse. Do the **byte-affecting** sealed-record change only after an explicit decision, because it can alter golden hashes and persisted artifacts. Do the **1,360-error index-signature migration** as a separate tracked effort with a ratchet, so it does not block the other wins.

---

# Workstream 1 — Enable the missing strict flags

## 1.1 Current state

`tsconfig.json:2-20` currently sets:

```
strict, noEmit, noUncheckedIndexedAccess, exactOptionalPropertyTypes,
noImplicitOverride, noFallthroughCasesInSwitch, verbatimModuleSyntax,
erasableSyntaxOnly, forceConsistentCasingInFileNames, skipLibCheck,
allowImportingTsExtensions, resolveJsonModule
```

Missing: `noUnusedLocals`, `noUnusedParameters`, `noImplicitReturns`, `noPropertyAccessFromIndexSignature`.

These four should **not** be treated as one change. Three are effectively free; one is a 92-file migration. Splitting them is the single most important decision in this workstream.

## 1.2 Step 1 — Enable `noImplicitReturns` (zero fallout)

**Evidence.** `tsc --noEmit --noImplicitReturns` reports 0 errors over all 814 TS files. The codebase consistently terminates non-void functions with a final `return` or `throw`. Representative near-misses that are already safe:

- `engine/info-network.ts:369-408` — `attendEvent` has three early `return { ok: false, ... }` branches but ends with a final `return { ok: true, ... }`.
- `providers/types.ts:105-126` — `readRetryAfterMs` has several early returns and a terminal `return Number.isNaN(date) ? undefined : ...`.

**Procedure.**

1. Add `"noImplicitReturns": true` to `tsconfig.json` `compilerOptions` (place it next to `noFallthroughCasesInSwitch`).
2. Run `bun run types`. Expect no new errors.
3. Run `bun run lint` and `bun test` as a sanity check.
4. Commit as its own change so a future regression is bisectable to this flag.

**Acceptance.** `tsc --noEmit` clean, no source edits required.

## 1.3 Step 2 — Enable `noUnusedLocals` and `noUnusedParameters`

**Evidence.** `tsc --noEmit --noUnusedLocals --noUnusedParameters` reports exactly 3 errors, all TS6133:

| File:line | Declaration | Notes |
|---|---|---|
| `src/farmbench/engine/livestock.ts:79` | `let _mortality = 0;` | unused local |
| `src/farmbench/runner/scripted.ts:820` | `function _advanceDirectSleep(...)` | unused top-level declaration |
| `src/farmbench/tools/livestock/registry-livestock.ts:155` | `function _inspectLivestock(...)` | unused top-level declaration |

**Why these surface.** TypeScript's `noUnusedParameters` exempts `_`-prefixed *parameters*, but `noUnusedLocals` does **not** exempt `_`-prefixed locals or top-level declarations. Biome's recommended `correctness/noUnusedVariables` and `noUnusedFunctionParameters` rules *do* exempt `_`-prefixed names, which is why these three pass lint today and were deliberately sanctioned by the team's naming convention.

**Decision — two viable paths.**

- **Option A (recommended): remove the dead declarations, then enable both flags.**
  First confirm each symbol is truly unreferenced (search the full repo, including tests and `plans/` docs, for `_mortality`, `_advanceDirectSleep`, `_inspectLivestock`). If unreferenced, delete them. This turns a naming-convention exception into actual dead-code removal and gives compile-time enforcement that cannot be bypassed by renaming to `_foo`.
- **Option B: keep the flags off.**
  Only justified if the three declarations are intentionally retained as scaffolding for planned work. In that case, defer and record the reason here. Given all three names read as abandoned draft code, Option A is the better default.

**Procedure (Option A).**

1. Grep for each identifier across `src/`, `tests/`, `scripts/`, and `plans/`. Confirm zero call sites.
2. Delete the three declarations. Do not "fix" them by adding a use; that would fabricate behavior.
3. Add `"noUnusedLocals": true` and `"noUnusedParameters": true` to `tsconfig.json`.
4. Run `bun run types`, `bun run lint`, `bun test`.
5. Note: `_`-prefixed *parameters* remain legal under `noUnusedParameters`, so existing callback signatures that name ignored args `_args` etc. are unaffected. Do not rename those.

**Acceptance.** Three dead declarations removed; both flags on; full check green.

## 1.4 Step 3 — `noPropertyAccessFromIndexSignature`: a staged migration, not a flag flip

**Evidence.** `tsc --noEmit --noPropertyAccessFromIndexSignature` reports **1,360 TS4111 errors across 92 files**. Representative distribution by area:

| Area | Approx. TS4111 errors | Dominant cause |
|---|---|---|
| `tools/` | ~640 | `input: Record<string, unknown>` bags with dotted access |
| `engine/` | ~151 | context bags and JSON-shaped records |
| `providers/` | ~89 | parsed provider payloads cast to `Record<string, unknown>` |
| `season/` | ~79 | CLI/JSON parsing |
| `persistence/` | ~52 | parsed JSON records |
| `settings.ts` | ~24 | `FarmBenchEnvironment = Readonly<Record<string, string \| undefined>>` |
| `runner/`, `validity/`, `cli/` | ~60 | misc parsed structures |

Simply adding the flag would break the build in 92 files. Because `tsconfig.json` strictness is project-wide (there is no per-file opt-out that would preserve the guarantee), the migration must happen **before** the flag is enabled.

### 1.4.1 Why the engine context is the revealing microcosm

`src/farmbench/engine/tick.ts:37-46`:

```ts
/** Structured tick system context exchanged between tick callers. */
export interface TickSystemContext extends Readonly<Record<string, unknown>> {
  readonly completedClock: SimClock;
}
```

- `context.completedClock` is an explicitly declared field → **179 accesses are safe**, no TS4111.
- `context.seed` is reachable **only** through the index signature → **24 TS4111 errors at 12 sites**, always in the guarded idiom `typeof context.seed === 'string' ? context.seed : 'farmbench'`. The `typeof` guard does not help: TS4111 is syntactic, so even inside a narrowing the access must be bracketed.

Affected sites: `engine/agronomy.ts:345`, `engine/bees.ts:404`, `engine/events.ts:80`, `engine/finance-system.ts:83`, `engine/labor-system.ts:382`, `engine/livestock.ts:305`, `engine/machinery-system.ts:76`, `engine/market-system.ts:100`, `engine/scheduler/index.ts:962,990`, `engine/supply-shocks.ts:320`, `engine/weather.ts:588`.

By contrast, the finance night subsystem deliberately uses a **named interface** — `FinanceNightContext` at `engine/finance/night-context.ts:18-28` declares `clock`, `seed`, `inspectionProbability`, `ecosystemPrograms?`, `paymentFailureCandidate?`, `forceMajeureGrantedNight?` as real fields. Every `ctx.clock`, `ctx.seed`, `ctx.paymentFailureCandidate` access there is safe. Likewise `LivestockHerdTickContext` (`engine/livestock-tick.ts:76-99`) and `ResumeDecisionContext`. This is the pattern to generalize: **closed key sets get named interfaces; genuinely open bags get bracket access.**

### 1.4.2 Interaction with `noUncheckedIndexedAccess` and the zero-`!` convention

`noUncheckedIndexedAccess` is already on (`tsconfig.json:10`), so bracket access returns `T | undefined`. Converting `obj.foo` to `obj['foo']` silences TS4111 but does **not** weaken the existing narrowing requirements — the result is still `unknown`/`undefined` until guarded.

The codebase has **zero non-null assertions**. Therefore the remediation must never "fix" a TS4111 by writing `obj['foo']!`. The correct pattern is to keep the guard that is almost always already present:

```ts
// before
const seed = typeof context.seed === 'string' ? context.seed : 'farmbench';

// after (bracket + same guard)
const seed =
  typeof context['seed'] === 'string' ? context['seed'] : 'farmbench';
```

For open bags with `??` defaults the same holds: `input['foo'] ?? default`.

### 1.4.3 Phase 0 — Add a ratchet before touching the 92 files

Before any bulk edit, add a custom check script that prevents the count from growing. This mirrors the project's existing ratchet style (`scripts/check-function-length.ts:6,9` has an `EXCEPTIONS` map and "zero ratcheted exceptions" discipline) and gives immediate value without a 92-file diff.

**Procedure.**

1. Create `scripts/check-index-access.ts` that uses `Bun.Glob` (the dynamic-scanning approach already used by `tests/unit/architecture.test.ts:8`) to enumerate `src/**/*.ts`.
2. For each file, use the TypeScript compiler API to find `PropertyAccessExpression` nodes whose receiver type is a type with a string index signature and whose property name is not a declared member. Count them.
3. Emit the current baseline (1,360) and fail only if `count > baseline`. Store the baseline as a checked-in number with a comment explaining it is decremented as files are migrated.
4. Wire the script into `package.json` `check` chain (a `"index-access"` script) and into `tests/unit/` with a spec under `lat.md/tests/` following the `require-code-mention: true` convention.
5. Run `bun run index-access` to confirm it passes at baseline.

This is a **Tier 2 enabler**; it is not Tier 1 CI work. It makes the large migration safe to do incrementally.

### 1.4.4 Phase 1 — Targeted, high-value fixes

Do these before the codemod because they reduce the count meaningfully with tiny diffs:

1. **`TickSystemContext`:** add `readonly seed: unknown;` as a named field at `engine/tick.ts:39`, next to `completedClock`. This removes all 24 engine seed errors. Verify `runTick` (`tick.ts:78-81`) still compiles — the spread `{ ...context, completedClock: state.clock }` already carries `seed` through, so no call-site changes are needed.
2. **`settings.ts`:** replace `Readonly<Record<string, string | undefined>>` (`settings.ts:46`) with an explicit interface listing the `FARMBENCH_*`, `OPENROUTER_*`, `XDG_*` keys actually read at `settings.ts:88-223`. Removes ~24 errors and documents the configuration surface.
3. **Other closed bags:** `providers/types.ts:8` `inputSchema`, `engine/memory.ts:85,87`, `engine/livestock-tick.ts:91-93` — evaluate each; if the key set is finite, prefer a named type.

### 1.4.5 Phase 2 — Batched codemod

1. Write a codemod (TypeScript compiler API transform) that rewrites `expr.foo` → `expr['foo']` **only** when the checker reports TS4111 on that node. Do not blanket-rewrite all dotted access; that would churn thousands of safe accesses.
2. Run it one directory at a time, in this order: `tools/` (~640), `engine/` (remaining ~127), `providers/` (~89), `season/` (~79), `persistence/` (~52), then the rest.
3. After each batch: run the ratchet (baseline must decrease), `bun run types`, `bun run lint`, `bun test`. Each batch should be its own commit with the new count in the message.
4. Manually review every rewritten site that had a `typeof`/`Array.isArray`/`Number.isFinite` guard to ensure the guard still applies to the bracketed expression. The mechanical rewrite preserves scope, but spot-check the tool registries' `input['x'] ?? default` patterns.

### 1.4.6 Phase 3 — Flip the flag

1. When the ratchet reports 0, remove `scripts/check-index-access.ts` from `check` (or keep it as a cheap assertion that the count stays 0 — keeping it is fine and provides a clearer failure message than TS4111).
2. Add `"noPropertyAccessFromIndexSignature": true` to `tsconfig.json`.
3. Run `bun run types`, `bun run lint`, `bun test`, `bun run golden`.
4. Update `lat.md/design-decisions.md` or `lat.md/error-model.md` if the change alters documented conventions about boundary parsing (it likely warrants a short note that open bags use bracket access).

**Acceptance.** Flag on; `tsc --noEmit` clean; no new `!` assertions; no `as any`; `bun run check` green.

---

# Workstream 2 — Replace `(error as Error).message` with a safe extractor

## 2.1 The problem

`strict: true` enables `useUnknownInCatchVariables`, so `catch (error)` binds `unknown`. The cast `(error as Error).message` defeats that safety:

- For a thrown string/number (`throw 'bad'`), `.message` is `undefined` — a silent loss of information.
- For `throw null` or `throw undefined`, the property access itself throws a `TypeError`, converting a deliberate domain rejection into an unexpected harness fault at the dispatcher boundary.

There are **30 production occurrences**, all in `catch (error)` blocks: 29 in `tools/registry/` and 1 in `engine/`. There are no `(err as Error)` or `(e as Error)` variants. One test occurrence (`tests/unit/catalog/validate.test.ts:49`) is out of scope.

### Complete production inventory

| File | Lines | Enclosing `code` / field shape |
|---|---|---|
| `tools/registry/finance.ts` | 102, 129, 207 | `INVALID_AMOUNT`, `data.message` |
| `tools/registry/finance.ts` | 165, 434, 849, 1198 | `VALIDATION_ERROR`, `data.message` |
| `tools/registry/insurance.ts` | 121, 273, 417, 522 | `VALIDATION_ERROR`, `data.message` |
| `tools/registry/info-economy.ts` | 890, 1017, 1135 | `VALIDATION_ERROR`, `data.message` |
| `tools/registry/finance-filings.ts` | 55, 141, 244 | `VALIDATION_ERROR`, `data.message` |
| `tools/registry/finance-credit.ts` | 215 | `VALIDATION_ERROR`, `data.message` |
| `tools/registry/finance-credit.ts` | **393** | `NOT_PLEDGED`, `data.reason` (**field is `reason`**) |
| `tools/registry/advanced-systems.ts` | 510, 790 | `VALIDATION_ERROR`, `data.message` |
| `tools/registry/markets.ts` | 562 | `INVALID_SALE`, `data.message` |
| `tools/registry/markets.ts` | 588 | `CONTRACTOR_UNAVAILABLE`, `data.message` |
| `tools/registry/observe.ts` | 1286 | `VALIDATION_ERROR`, `data.message` |
| `tools/registry/market-channels.ts` | 599 | `INVALID_SALE`, `data.message`; **returns `state: working`, not `state`** |
| `tools/registry/compliance.ts` | 491 | `VALIDATION_ERROR`, `data.message` |
| `tools/registry/certification.ts` | 195 | `UNKNOWN_CERTIFICATION`, `data.applicationId` + `data.message` |
| `tools/registry/leases.ts` | 210 | `VALIDATION_ERROR`, `data.message` |
| `tools/registry/labor.ts` | 721 | `VALIDATION_ERROR`, multi-line `data`, field `message` |
| `engine/marketing-contracts.ts` | 304 | `VALIDATION_ERROR`, `data.message` — the only non-registry site |

The exceptions at `finance-credit.ts:393` (`reason`), `labor.ts:721` (multi-line `data`), `certification.ts:195` (extra field), and `market-channels.ts:599` (`state: working`) are the traps in a blind find-and-replace.

## 2.2 Existing infrastructure to reuse — and one important correction

`src/farmbench/core/errors.ts:155-186`:

```ts
/** Bounded, typed harness fault evidence retained for attempt classification. */
export interface HarnessFault {
  readonly at: string;
  readonly message: string;
  readonly stack?: string;
}

/** Maximum harness faults retained per session (oldest dropped first). */
export const MAX_HARNESS_FAULTS = 32;

/** Converts an unknown thrown value into one bounded harness fault record. */
export function harnessFaultFrom(error: unknown, at: string): HarnessFault {
  const message = error instanceof Error ? error.message : String(error);
  const stack =
    error instanceof Error && error.stack !== undefined
      ? error.stack.slice(0, 1_024)
      : undefined;
  return {
    at,
    message,
    ...(stack === undefined ? {} : { stack }),
  };
}
```

**Correction to the original Tier 2 phrasing:** `harnessFaultFrom()` bounds the **stack** to 1,024 characters and the retained **list** to 32 (`appendHarnessFault` at `:179-186`), but it does **not** bound or truncate the message. Any doc or code that claims the message is bounded is wrong. Also note the conditional spread: when there is no stack, the `stack` key is *absent*, not `undefined` — this matters under `exactOptionalPropertyTypes` and for canonical hashing.

The canonical harness-fault wrapper is `pushHarnessError` at `runner/dispatcher.ts:628-635`:

```ts
/** Records a bounded, typed harness fault for attempt-level classification. */
function pushHarnessError(session: ToolSession, error: unknown, at: string): void {
  appendHarnessFault(session.harnessErrors, harnessFaultFrom(error, at));
}
```

The same `unknown → string` extraction is duplicated verbatim at `tools/tool-codes.ts:311` inside `classifyToolError`.

## 2.3 Decision — add a neutral `errorMessage()`, do not call `harnessFaultFrom()` at the 30 sites

The original Tier 2 wording suggested using `harnessFaultFrom()`. Direct use is **not recommended**, for three reasons:

1. **Wrong semantics.** `HarnessFault` is documented as "evidence retained for attempt classification" and flows into `session.harnessErrors` → `AttemptManifest` → `contentHash`. The 29 registry catches are deliberate **domain rejections** (`VALIDATION_ERROR`, `INVALID_AMOUNT`, `INVALID_SALE`, `NOT_PLEDGED`, …). They are caught inside the handler precisely so the dispatcher's `classifyToolError` never sees them and `classified.harness` stays `false`. Routing them through a harness helper would blur the taxonomy the error model exists to enforce.
2. **Wrong output shape if misused.** `data: harnessFaultFrom(...)` would change tool payloads from `{ message: string }` to `{ at, message, stack? }`. That is an observable provider-facing change.
3. **Unnecessary allocation and invented tags.** `.message` on a fresh `HarnessFault` allocates an object with a 1 KB stack that is immediately discarded, and forces every tool file to invent an `at` tag.

**Recommended approach:** introduce a single neutral helper in `core/errors.ts` that is the one audited `unknown → string` extraction point, and have all three paths use it.

```ts
/** Safely extracts a human-readable message from an unknown thrown value. */
export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
```

Then:

- `core/errors.ts:167` → `const message = errorMessage(error);`
- `tools/tool-codes.ts:311` → `const message = errorMessage(error);`
- all 30 sites → `data: { message: errorMessage(error) }` (or the appropriate field name).

This fixes the actual hazard, keeps the message byte-identical for real `Error`s, and makes the three extraction paths impossible to drift apart.

## 2.4 Procedure

1. **Add the helper and its tests first.** Add `errorMessage` to `core/errors.ts` with the doc comment above. Add cases to `tests/unit/core/errors.test.ts` covering `new Error('boom')` → `'boom'`, `'plain'` → `'plain'`, `null` → `'null'`, `undefined` → `'undefined'`, and a numeric throw → `'42'`. Follow the existing `@lat:` backlink convention: add a leaf section under `lat.md/tests/` for this behavior and place exactly one `# @lat:` comment next to the test.
2. **Rewire the two existing extractors.** Change `harnessFaultFrom` (`errors.ts:167`) and `classifyToolError` (`tool-codes.ts:311`) to call `errorMessage`. Confirm `tests/unit/core/errors.test.ts:57-74` and `tests/unit/tools/boundary.test.ts:66-71` still pass.
3. **Replace the 30 sites mechanically**, preserving each site's field name and surrounding shape. Use a scripted edit keyed on the exact string `(error as Error).message` → `errorMessage(error)`, then manually fix the imports in each file and hand-check the four exception sites listed in §2.1.
4. **Add a tool-boundary negative test.** Add a test that makes a tool handler throw a non-`Error` value and asserts the returned envelope still carries a string message (and that no harness fault was recorded). This is the regression test the current suite lacks.
5. **Do not touch** the ~70 other catch blocks that rethrow, classify, log, or swallow. Specific exclusions: `providers/ollama.ts:131-134`, `providers/openrouter.ts:159-160,196-197`, `persistence/archive.ts:107-121,353`, `persistence/atomic-write.ts:27-39`, `season/progress.ts:67-76`, `engine/scheduler/work-orders.ts:589-595` (`console.warn`), and the tool-registry bare catches such as `info-economy.ts:311-320`. The `.code` inspections at `archive.ts:112,118` and `progress.ts:71` are a different cast shape and must remain.

## 2.5 Risk analysis

**Golden hashes are safe.** The golden no-op test (`tests/golden/noop-run.test.ts:39-64`) asserts 1,460 `stateHash` values plus `catalogHash`, `initialStateHash`, and `finalClock` over `FarmState`. Tool result `data.message` is not part of `FarmState`. `attemptContentHash` (`manifests.ts:34-42`, built at `season/attempt.ts:525-598`) includes `stateHash`, a transcript-round **count**, warnings, and `harnessErrors` — but not tool result `data` payloads. Because message text is unchanged for real `Error`s and nothing is added to `harnessErrors`, neither golden shards nor manifest hashes move.

**Exact-string assertions are safe.** No test asserts the specific message text from any of the 30 sites. The closest assertions test `harnessFaultFrom`/`classifyToolError` directly with identical expected strings, or use loose `toContain`/regex checks.

**The only behavioral delta is the fix:** non-`Error` throws now produce `String(error)` instead of `undefined`/a `TypeError`. That matches `harnessFaultFrom`'s documented behavior and `errors.test.ts:64`.

**Acceptance.** Zero `(error as Error)` casts in `src/`; one `errorMessage` definition with three call sites plus the 30 replacements; new negative test green; `bun run types`, `bun run lint`, `bun test`, `bun run golden` all pass.

---

# Workstream 3 — Tighten the public tool-result boundary

## 3.1 The two hollow types

### `ToolResultCode` (`tools/tool-codes.ts:36-37`)

```ts
/** Result code contract: canonical codes are typed, legacy codes stay strings. */
export type ToolResultCode = CanonicalToolErrorCode | (string & {});
```

`string & {}` is a type-level no-op: the empty object type contributes no members, so the intersection reduces to `string`. The type offers no autocomplete, no typo detection, and no exhaustiveness. The stated intent in the file header (`:7-15`) is the opposite:

> "Every code a tool handler can return is registered here. The boundary test re-extracts `code: '...'` literals from `src/farmbench/tools` and fails when a new code appears without registration, so tools cannot invent free-form codes silently."

That guarantee is currently enforced only at **runtime** by `tests/unit/tools/boundary.test.ts:175-192`, which regex-extracts `code: '([A-Z][A-Z0-9_]+)'` literals and asserts `isKnownToolCode`. The type system contributes nothing.

Key facts:
- `CANONICAL_TOOL_ERROR_CODES` (`:20-30`) is an `as const` tuple of 9 literals.
- `BOUNDARY_RESULT_CODES` (`:51-63`) is a `Set<string>` of 11 codes.
- `TOOL_RESULT_CODES` (`:66-274`) is a `Set<string>` of 207 handler codes.
- Deduplicated union of all sets plus `OK` is **220 distinct code strings**.
- The only consumer of `ToolResultCode` is `registry-types.ts:9,15` (`ToolInvocationResult.code`). It is **not** exported from any `public/` barrel.

### `ToolEnvelope` (`runner/dispatcher.ts:208-226`)

```ts
/** Structured tool envelope exchanged between dispatcher callers. */
export interface ToolEnvelope {
  readonly ok: boolean;
  readonly status: ToolStatus;
  readonly code: string;              // not even ToolResultCode
  readonly data: unknown;
  readonly stateHash: string;
  readonly navCents: number;
  readonly roundsUsed: number;
  readonly roundsLeft: number;
  readonly availableTools: readonly string[];
  readonly phaseClosed?: { /* unchanged */ };
}
```

- `ok: boolean` is not a discriminant. `if (!result.ok)` narrows nothing; `data` stays `unknown`, `code` stays `string`.
- `status: ToolStatus` is `'ok' | 'queued' | 'partial' | 'rejected' | 'error'` (`registry-types.ts:252`) and is derived from `code` at runtime by `toolStatusForCode` (`:255-269`), but the type does not connect them.
- `code: string` is wider than `ToolResultCode`.
- Production envelope construction is centralized in `envelope()` (`dispatcher.ts:428-450`), with wrappers `rejectedToolEnvelope` (`:457-466`), `withCurrentRoundMetadata` (`:118-129`), and `envelopeAfterBudgetClosure` (`:530-543`). The only other reference is a cast: `session.idempotency.get(callId) as ToolEnvelope` (`:608`).

### Consumer symptoms

- 67 `.ok` branches in `src/`, 89 in tests — none narrow `data`.
- 249 `.code === / !==` comparisons across `src/` and tests.
- **7 blind `data` casts in `src/`** and **426 in tests**, e.g. `personas.ts:167-171`:

```ts
function workerIdFrom(result: ToolEnvelope): string | null {
  const data = result.data;
  if (data === null || typeof data !== 'object') return null;
  const id = (data as { id?: unknown }).id;
  return typeof id === 'string' && id.length > 0 ? id : null;
}
```

- No type guard exists anywhere: zero `x is T` guards over envelopes, zero `'data' in` checks.
- `tests/unit/tools/boundary.test.ts:168` asserts only `expect(typeof result.ok).toBe('boolean')` — the weakest possible contract.
- No `expect-type` assertion pins either type's shape. `zz-todo-v3-contracts.test.ts:1091,1096` only assert `invokeTool`/`createSession` are not `any`; `boundary.test.ts:244,250` do the same for `canonicalToolCode`/`isKnownToolCode`. **A shape change would pass CI unnoticed.**

## 3.2 Public-API and manifest implications

- `ToolEnvelope` **is published**, as a type-only export: `public/ops-runner.ts:51` → `export type { ToolEnvelope, ToolSession } from '../runner/dispatcher.ts'`, re-exported through `public/runner.ts:2` and `index.ts:4-13`.
- `ToolResultCode` and `CanonicalToolErrorCode` are **not** published; `public/core.ts:23-31` publishes the `Error` family but no tool-code types.
- `scripts/generate-api-manifest.ts:14-23` builds the manifest from `Object.keys(await import(index.ts))` — a **runtime** import. Type-only exports are erased, so the manifest contains `invokeTool`, `invokeBatch`, `createSession`, `sessionState` but **no** `ToolEnvelope` or code types.
- Consequence: tightening `ToolEnvelope` is a TypeScript-level breaking change for external consumers that is **invisible to `api:check` and `release-check`**. If new type guards are added as **value** exports from `public/ops-runner.ts`, the manifest fingerprint *will* change and must be regenerated with `bun run api:manifest`.

## 3.3 Existing models to imitate

- `engine/commands.ts:39-45` — `CommandResult<Data>` uses `readonly ok: true; readonly code: 'OK'; readonly data: Data`. This is the right success-branch shape, but it has no failure branch (failures throw).
- `HarnessError` (`core/errors.ts:188-199`) uses `readonly code = 'HARNESS_ERROR' as const` — a literal-typed discriminant.
- `ProviderError` (`providers/types.ts:56-78`) is a closed code union with metadata.
- `persisted-json.ts:16,19` uses a literal union for `code`.

There is **no existing success+failure discriminated union** to copy wholesale. This must be introduced here.

## 3.4 Decision — staged rollout with a generic default

### Stage A — Make `ToolResultCode` a real closed union (type-only, no runtime change)

1. Convert `BOUNDARY_RESULT_CODES` (`:51-63`) and `TOOL_RESULT_CODES` (`:66-274`) from `Set<string>` to `as const` tuples, or add companion `type` aliases derived from the literal lists. The existing `CANONICAL_TOOL_ERROR_CODES` already uses `as const`.
2. Redefine:

```ts
export type ToolResultCode =
  | CanonicalToolErrorCode
  | (typeof BOUNDARY_RESULT_CODES)[number]
  | (typeof TOOL_RESULT_CODES)[number];
```

3. Keep `canonicalToolCode`'s return type (`CanonicalToolErrorCode | string`, `:279`) initially to avoid rippling into callers that legitimately handle arbitrary strings; narrow it in a later pass if desired.
4. Verify the union still contains exactly the 220 previously accepted strings. Add a compile-time assertion using `expect-type` that representative codes from each of the three sets are assignable to `ToolResultCode`, and that a deliberate typo is not.
5. Confirm `tests/unit/tools/boundary.test.ts:175-192` still passes — the regex test reads source literals, not the type, so it should be unaffected.

**Risk:** all ~200 handler `code: '...'` literals are now checked at compile time. Any literal missing from the three sets will fail to compile — which is the point. Fix by registering the code, not by widening the type.

### Stage B — Make `ToolEnvelope` a discriminated union on `ok`, with a generic `data`

Keep `status: ToolStatus` in both branches initially; do **not** try to tie `status` to `code` at the type level in the same change (that requires deriving rejected/error code sets and would multiply risk). Keep the failure `message` **inside `data`** as `ToolFailureData` so no new top-level field changes transcript or serialized payloads.

```ts
interface ToolEnvelopeBase {
  readonly status: ToolStatus;
  readonly code: ToolResultCode;
  readonly stateHash: string;
  readonly navCents: number;
  readonly roundsUsed: number;
  readonly roundsLeft: number;
  readonly availableTools: readonly string[];
  readonly phaseClosed?: { /* unchanged */ };
}

export type ToolEnvelope<TData = unknown> = ToolEnvelopeBase &
  (
    | { readonly ok: true; readonly data: TData }
    | {
        readonly ok: false;
        readonly data: TData & {
          readonly tool?: string;
          readonly message?: string;
          readonly harness?: boolean;
          readonly issues?: readonly { readonly path: string; readonly message: string }[];
        };
      }
  );
```

Notes:
- `ToolEnvelope<TData = unknown>` keeps all 426 existing test casts compiling unchanged (default `unknown`). That is essential to keep the diff reviewable.
- `ok: true` / `ok: false` become real literal discriminants, so existing `if (!result.ok)` branches now narrow — a pure win with no call-site churn.
- The failure branch's `data` intersection is intentionally permissive (`?` fields) because the 220 codes produce several different payload shapes (`{ reason }`, `{ bytes, limit }`, `{ name }`, `{ tool, phase }`, …). Tightening it further is Stage C.

### Stage C — Typed failure data and per-tool success data

1. Define `ToolFailureData` as a discriminated union keyed by `code` for the dispatcher-emitted failures enumerated at `dispatcher.ts:653-805` and `:874-897` (`ROUND_BUDGET_EXHAUSTED`, `PAYLOAD_TOO_LARGE`, `LIMIT_REACHED`, `UNKNOWN_TOOL`, `TOOL_NOT_AVAILABLE`, `BANKRUPT`, `PHASE_NOT_ALLOWED`, `VALIDATION_ERROR`, `HARNESS_ERROR`).
2. Let high-value call sites opt into a typed `data` via `ToolEnvelope<{ id: string }>` etc., starting with `personas.ts:167-171` and `validity/engine-exploits.ts:81,117,169` to delete the 7 production casts.
3. Do **not** attempt to type all 426 test casts in the same change.

### Stage D — Narrowing guards and manifest regeneration

```ts
export function isSuccessfulEnvelope<TData>(
  e: ToolEnvelope<TData>,
): e is ToolEnvelope<TData> & { ok: true } {
  return e.ok === true;
}

export function isFailedEnvelope<TData>(
  e: ToolEnvelope<TData>,
): e is ToolEnvelope<TData> & { ok: false } {
  return e.ok === false;
}
```

- Export these from `runner/dispatcher.ts` and re-export from `public/ops-runner.ts` if external consumers need them.
- Replace the idempotency cache cast at `dispatcher.ts:608` with a runtime guard plus a narrowing assertion.
- If guards are added as **value** exports, run `bun run api:manifest` to refresh `api-manifest.json`; `bun run api:check` must then pass.

## 3.5 Change map

| File | Lines | Change | Risk |
|---|---|---|---|
| `tools/tool-codes.ts` | 20-30, 51-63, 66-274, 36-37, 279 | `as const` tuples; real `ToolResultCode` union | Low/med |
| `tools/registry-types.ts` | 13-19, 75-85, 252-269 | `ToolInvocationResult.code` now meaningful; align status predicates | Low |
| `runner/dispatcher.ts` | 209-226, 428-450, 457-466, 530-543, 568-573, 592-626, 608, 638-990, 1018-1092 | Adopt union; restructure `envelope()`; add guards | **High** |
| `runner/dispatcher-transcript.ts` | 41-69, 137-153 | Keep data `unknown`; possibly type the `Observation` cast at `:56` | Low |
| `runner/scripted.ts` | 241-643, 896-910 | `.code ===` narrowing; mirror union in `invokeDirectTool` | Medium |
| `runner/personas.ts` | 167-171, 206-384 | Remove cast via typed success envelope | Low |
| `runner/lifecycle-drivers.ts` | 999, 1030, 1115 | Code comparisons narrow correctly | Low |
| `runner/play.ts`, `runner/delegation.ts`, `season/human-baseline.ts` | play:231, delegation:172-193,304, human-baseline:106,230 | `.ok` filters/guards | Low |
| `providers/session.ts` | 953 | `tail.code === 'OK'` narrows | Low |
| `validity/engine-exploits.ts` | 81, 117, 169 | Delete data casts via generic | Medium |
| `public/ops-runner.ts` | 51 | Re-export union + guards; regenerate manifest if guards are values | Low / manifest |
| `tests/**` | 426 `.data as`, 32 `ok:` literals, 107 `code:` literals | Mostly unchanged thanks to `TData = unknown` | Low churn |
| `lat.md/error-model.md`, `lat.md/tool-domains.md`, `lat.md/public-api.md` | 13-19 / 19-23 / 7-11 | Document closed union and discriminants after landing | Docs |

## 3.6 Verification specific to this workstream

- Add explicit `expectTypeOf` assertions pinning the union shape. Since none exist today, add at least:
  - `expectTypeOf<ToolEnvelope>().extract<{ ok: true }>().not.toBeNever()`
  - `expectTypeOf<ToolEnvelope>().extract<{ ok: false }>().not.toBeNever()`
  - an assertion that narrowing on `ok` yields a `data` whose type is not `never`.
- Keep `tests/unit/tools/boundary.test.ts:168`'s runtime `typeof result.ok === 'boolean'` check — it still holds.
- `bun run types`, `bun run lint`, `bun test`, `bun run api:check` (after Stage D), `bun run golden`.

**Acceptance.** `ToolResultCode` admits exactly the 220 runtime codes and rejects typos at compile time; `ToolEnvelope` is a discriminated union with a typed failure branch; the 7 production `data` casts are gone; type-contract tests added; API manifest regenerated if runtime exports changed.

---

# Workstream 4 — Review the `as unknown as` / `as unknown` casts

## 4.1 Complete enumeration

### The five production `as unknown as` double casts

| # | Location | Expression |
|---|---|---|
| 1 | `runner/results.ts:410` | `verifySealedRunResultRecord(value) as unknown as RunResultRecord` |
| 2 | `persistence/run-manager.ts:277` | `createSealedRunResultRecord(record, flags.provenance) as unknown as RunResultRecord` |
| 3 | `tools/dry-run.ts:45` | `(state as unknown as Record<string, unknown>)[key]` |
| 4 | `tools/dry-run.ts:48` | `(result.state as unknown as Record<string, unknown>)[key]` |
| 5 | `runner/tool-validation.ts:52` | `sharedAjv.compile(schema) as unknown as CompiledToolValidator` |

### The other eight `as unknown` in `src/`

| Location | Expression | Nature |
|---|---|---|
| `engine/state/canonical.ts:65` | `JSON.parse(encoded) as unknown` | **correct** `any → unknown` direction; keep |
| `engine/zone-fanout.ts:36` | `(input.zones ?? input.zoneIds ?? input.zone_ids) as unknown` | no-op |
| `tools/registry/finance-filings.ts:215` | `(input.yields ?? input.yieldsBuPerAcre) as unknown` | no-op |
| `tools/registry/labor.ts:113` | `(input.certifications ?? input.certs) as unknown` | no-op |
| `season/cli.ts:966` | `(parsed as { calls: unknown[] }).calls as unknown[]` | redundant after `Array.isArray` |
| `providers/prompt.ts:366` | `(parsed as { calls: unknown[] }).calls as unknown[]` | redundant after `Array.isArray` |
| `tools/livestock/registry-livestock.ts:516` | `input.animalIds as unknown[]` | redundant after `Array.isArray` |
| `tools/livestock/registry-livestock.ts:1096` | `input.animalIds as unknown[]` | redundant after `Array.isArray` |

Out of scope: 27 `as unknown` occurrences in `tests/` (deliberate partial fixtures), 3 in `scripts/` (`validity-gates.ts:89`, `calibration-report.ts:139,345`).

## 4.2 Cast #3/#4 — `dry-run.ts:45,48` (low risk, fix now)

```ts
const previewChanges =
  previewDigest === canonicalHash(state)
    ? []
    : Object.keys(state)
        .filter(
          (key) =>
            canonicalHash(
              (state as unknown as Record<string, unknown>)[key],
            ) !==
            canonicalHash(
              (result.state as unknown as Record<string, unknown>)[key],
            ),
        )
        .sort();
```

`FarmState = FarmCore & Partial<ExtendedFarmSystems>` (`engine/state/types.ts:468`) is an intersection of interfaces with no string index signature, so even a single `state as Record<string, unknown>` is rejected. But `Object.keys` only returns keys that actually exist on the object, so a `keyof FarmState` assertion is precise.

**Verified replacement (0 diagnostics under current tsconfig):**

```ts
const previewChanges = (Object.keys(state) as (keyof FarmState)[])
  .filter(
    (key) =>
      canonicalHash(state[key]) !== canonicalHash(result.state[key]),
  )
  .sort();
```

This preserves `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`, introduces no `!`, and leaves `previewChanges` ordering and digest logic untouched.

## 4.3 Cast #5 — `tool-validation.ts:52` (low risk, fix now)

```ts
let validate = TOOL_ARG_VALIDATORS.get(schema);
if (validate === undefined) {
  validate = sharedAjv.compile(schema) as unknown as CompiledToolValidator;
  TOOL_ARG_VALIDATORS.set(schema, validate);
}
```

`CompiledToolValidator` is a hand-rolled interface at `tool-validation.ts:5-13`:

```ts
interface CompiledToolValidator {
  (value: unknown): boolean;
  errors?:
    | readonly { readonly instancePath?: string; readonly message?: string }[]
    | null;
}
```

The source is Ajv 8.20's `ValidateFunction<unknown>` (`node_modules/ajv/dist/types/index.d.ts:46-53`) with `errors?: ErrorObject[]`. The comment at `:44-46` explains which schema is used (hand-written, not generated) — it does **not** justify the cast.

**Verified finding: this double cast is redundant.** Both of these produce 0 diagnostics with the pinned dependencies:

```ts
const v: CompiledToolValidator = sharedAjv.compile(schema);
const v = sharedAjv.compile(schema) as CompiledToolValidator;
```

The predicate signature, `ErrorObject[]` vs `readonly {instancePath?, message?}[]`, and extra optional parameters are all structurally compatible under `strictFunctionTypes` + `exactOptionalPropertyTypes`.

**Fix:** delete the `unknown` bridge. Either use the direct assignment above, or import `ValidateFunction` from Ajv and delete the hand-rolled interface entirely, mapping `ErrorObject.instancePath/message` at `:56-62`. Preserve the structured `issues` output exactly. This is the clearest case of a cast masking a stale artifact rather than a real boundary.

## 4.4 Casts #1/#2 — sealed records (high risk, needs an explicit decision)

### What is happening

- `RunResultRecord` (`results.ts:216-245`) has `schemaVersion: Type.Literal(1)` with **optional** `provenance` / `provenanceFingerprint`.
- `SealedRunResultRecord` (`results.ts:248-273`) has `schemaVersion: Type.Literal(2)` with **required** provenance and fingerprint.
- The two types are mutually unassignable because of the disjoint literal `1` vs `2`. A single `as RunResultRecord` produces TS2352 ("Types of property 'schemaVersion' are incompatible. Type '2' is not comparable to type '1'."), so the `unknown` bridge is genuinely required **for the current expression**.
- Both casts sit on a real, well-implemented trust boundary: `verifySealedRunResultRecord` (`results.ts:556-597`) runs Ajv validation, recomputes the provenance fingerprint, re-validates the score, and cross-checks provenance against the run; `createSealedRunResultRecord` (`results.ts:704-747`) validates before stamping v2.

### The semantic inconsistency

At `results.ts:573-587`, `verifySealedRunResultRecord` actually **constructs a genuine v1 object** for cross-validation and then **discards it**; it returns `sealed` (the v2 object) at `:596`. The "v1 view" is therefore a compile-time fiction: the runtime object still carries `schemaVersion: 2`.

Observable consequences:

- `compareRunResultRecords` (`results.ts:666-683`) includes `schemaVersion` in compared fields, so a sealed v2 vs plain v1 record reports a difference.
- `writeRunResultRecord` (`results.ts:749-768`) serializes with `JSON.stringify(record, null, 2)` at `:759`, so persisted sealed cards carry `"schemaVersion": 2` despite every `RunResultRecord` annotation claiming `1`. Conflict detection at `:763` uses `canonicalStringify` on that same shape.
- `validateLeaderboard` (`results.ts:1064-1094`) calls `validateRunResultRecord(entry.medianRun)` (which accepts v2) while `LeaderboardSchema.medianRun` is v1-only — an internal inconsistency.
- `RunResultRecord` is publicly re-exported at `public/ops-runner.ts:142,158`.

### Decision — two options

**Option A (recommended first): type-only honesty, zero byte change.**
Introduce an explicit public view type and stop lying about the literal:

```ts
export type PublicRunResultRecord = RunResultRecord | SealedRunResultRecord;
```

- Change the return type of `validateRunResultRecord` (`:401`), `persistManagedRunResult` (`persistence/run-manager.ts:257`), and the `published` local (`:274-277`) to `PublicRunResultRecord`.
- Add a single documented assertion helper `asPublicRunResultRecord(value: SealedRunResultRecord): PublicRunResultRecord` that states the version invariant in one audited place — modeled on `validateCatalogValue<T>` (`catalog/validate.ts:28-49`), whose header explicitly says "the guard narrows `unknown` to `T`, so no `as` cast is needed downstream."
- Update the two cast sites to call that helper. The `unknown` bridge remains internally but is confined to one named, documented function instead of two ad-hoc sites.
- **Zero runtime bytes change**, so no golden update is needed. Ripple: `RunResultRecord` consumers (leaderboard, ranking) must accept the union; this is a public TypeScript API change but a runtime-compatible one.

**Option B (follow-up, only with explicit sign-off): real v1 reconstruction.**
Make `verifySealedRunResultRecord` return the already-built v1 `scoreRecord` (`:573-587`) augmented with `provenance` and `provenanceFingerprint`, so the static type matches the runtime object. This is semantically clean but **changes persisted bytes and digests**:

- `canonicalHash(validateRunResultRecord(...))` in `validity/counterfactual.ts:173-174`.
- `JSON.stringify` at `results.ts:759` and conflict comparison at `:763`.
- Golden shards for any run that persists sealed records (the golden no-op run does not, but other fixtures may).

If Option B is chosen, follow the golden-update protocol: `Golden-Update: true` trailer and a `Comparability:` note in `CHANGELOG.md` per `CONTRIBUTING.md:30-32`, and regenerate fixtures with `bun run golden:update`. Note that the golden-update gate script is not currently wired into `check` (a Tier 1 concern), so the human review step is essential.

**Recommended sequence:** land Option A now; keep Option B as a separate, explicitly-approved change with golden regeneration.

## 4.5 The no-op and redundant plain casts (low risk, fix now)

- `engine/zone-fanout.ts:36`, `tools/registry/finance-filings.ts:215`, `tools/registry/labor.ts:113`: the source is already `unknown` (indexed from `Record<string, unknown>` via `asRecord`), so `unknown as unknown` is a no-op. Delete the cast; the downstream `Array.isArray(...)` at `:44`, `:216`, `:114` already narrows.
- `season/cli.ts:966`, `providers/prompt.ts:366`: rely on the existing `Array.isArray((parsed as { calls?: unknown }).calls)` check, bind to a local, then iterate with the existing per-entry object/`name` guards. Drop `as unknown[]`.
- `tools/livestock/registry-livestock.ts:516,1096`: bind `const animalIds = input.animalIds; if (Array.isArray(animalIds)) { animalIds.filter(...) }` and drop the assertion. The `(v): v is string` predicate at `:517`/`:1097` is unchanged.

Keep `engine/state/canonical.ts:65` exactly as-is — that cast widens `any` to `unknown` and is what forces `parseCanonicalEnvelope` to validate. Removing it would let `any` flow past `:53-59`.

## 4.6 Official pattern for the single assertion point

The project's documented safe-narrowing mechanism is `validateCatalogValue<T>` (`catalog/validate.ts:28-49`) using `sharedAjv.compile<T>(Schema)` so the guard narrows `unknown` to `T` with no downstream cast. Any new helper introduced in this workstream should follow that shape: one exported, documented assertion point; no scattered `as unknown as`.

**Acceptance.** `dry-run` and Ajv casts removed with verified 0-diagnostic replacements; the six no-op/redundant casts deleted; the two sealed-record casts confined to one documented helper via Option A; no golden fixture changes unless Option B is explicitly approved.

---

## 5. Cross-cutting rules that apply to every workstream

1. **Never introduce `!`, `as any`, `@ts-ignore`, or `biome-ignore`.** The codebase has zero of each and that is a deliberate standard.
2. **Respect `exactOptionalPropertyTypes`.** Use conditional spreads (`...(x === undefined ? {} : { x })`) rather than emitting `undefined` keys. This is especially critical in `core/errors.ts:172-176` and any new result types.
3. **Respect `noUncheckedIndexedAccess`.** Bracket access yields `T | undefined`; keep the existing `??` / `typeof` / `Array.isArray` guards. Do not assert presence.
4. **Golden-hash safety gate.** Before changing any value that can reach `canonicalHash`, `stateHash`, `attemptContentHash`, or `JSON.stringify` of persisted records, run `bun run golden` and `bun test`. If a hash moves, stop and decide whether the change is intentional; only then follow the `Golden-Update: true` + `Comparability:` protocol.
5. **Spec backlinks for new tests.** Any new test group must live under a spec in `lat.md/tests/` with `require-code-mention: true`, and carry exactly one `# @lat:` comment at the test. `lat check` enforces both directions.
6. **API manifest.** If any new **value** export is added to `public/ops-runner.ts` or `public/core.ts`, run `bun run api:manifest` and verify `bun run api:check`.
7. **Verification ladder after each commit:** `bun run types` → `bun run lint` → `bun test` → `bun run golden` → `bun run check`. Run `lat check` at the end (see the environment caveat below).
8. **Update `lat.md/` at implementation time, not now.** Specifically: `lat.md/error-model.md:15-19` (closed code union + discriminants), `lat.md/public-api.md` (ToolEnvelope shape), `lat.md/tool-plumbing.md` (envelope construction), and `lat.md/design-decisions.md` (strict-flag convention if index access is migrated). Use narrow source-symbol links such as `[[src/farmbench/tools/tool-codes.ts#ToolResultCode]]` rather than whole-file links.

---

## 6. Environment caveats observed while writing this doc

- The `lat` CLI is **not on PATH** in this environment (`command -v lat` returns nothing; there is no `lat` entry in `node_modules/.bin`). The `lat_check` tool reports only "Check failed" without diagnostics. Consequently `lat search` / `lat check` could not be used for grounding; all findings here come from direct reads and compiler runs. Before executing this plan in an environment with `lat` configured, run `lat check` to confirm the knowledge graph is healthy, and fix any pre-existing validation errors first.
- `rg` is not available in the shell used for measurement; compiler counts were obtained with `tsc` output processed by other means. Re-measure with your available tooling if you want to confirm the numbers.

---

## 7. Open decisions to resolve before implementation

1. **Sealed records:** Option A (type-only union, no byte change) now, Option B (real v1 reconstruction + golden regeneration) later? Recommended: yes.
2. **ToolEnvelope failure message:** keep it inside `data` (as proposed) to avoid changing serialized payloads, or add a top-level `message` field? Recommended: keep inside `data`.
3. **ToolResultCode:** preserve all 220 codes (recommended) or reduce to the 9 canonical codes? Reducing would be a runtime behavior change to `isKnownToolCode` and would break legitimate handler codes.
4. **Narrowing guards:** export them as public **values** (API manifest change, more useful externally) or keep them internal (no manifest churn)? Recommended: internal first, export only if a concrete consumer needs them.
5. **`noPropertyAccessFromIndexSignature`:** commit to the full 92-file codemod, or keep the ratchet permanently and never flip the flag? Recommended: ratchet first, codemod, then flip — but this is the largest effort item and should be scheduled separately.
