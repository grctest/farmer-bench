# Step 2 — Classify the seam

Decide whether each unsafe value is an **open bag** (bracket access with
`typeof` and `??` guards, never a non-null assertion) or a **closed key set**
(named fields on an interface such as `TickSystemContext` or
`FinanceNightContext`). This document records the classification reached from
`lat.md/design-decisions.md#Compile-time strictness`; no edits are proposed
here beyond the pointers to `findings-and-fixes.md`.

## 2.1 The project's own rule

`lat.md/design-decisions.md:61-66` states the model verbatim:

> Open bags such as tool `input` use bracket access with the existing `typeof`
> and `??` guards — never a non-null assertion — while closed key sets are named
> fields on interfaces such as `TickSystemContext` and `FinanceNightContext`.
> `errorMessage` replaces caught-value casts so a thrown non-`Error` is
> normalized instead of yielding `undefined`.

`tsconfig.json:16` (`noPropertyAccessFromIndexSignature`) makes this mechanical:
dot access on an index-signature bag fails to compile. The audit confirmed
that the 86 `input.<field>` accesses under `src/farmbench/tools/` are on *typed*
closed interfaces (e.g. `field-work-advisory.ts:117-165`,
`land-auctions.ts:57-105`), while 526 `input['…']` bracket accesses are the open
bag. The open-bag discipline is therefore already followed for `input`.

## 2.2 Closed key sets that are typed as open — the main mismatch

| Symbol | File / line | Current type | Classification | Finding |
|---|---|---|---|---|
| `TickSystemContext.seed` | `engine/tick.ts:41-45` | `readonly seed?: unknown` on `Readonly<Record<string, unknown>>` | **Closed key set** (one named, optional field) typed as open/unknown | **F-07** |
| `ToolEnvelope` success data | `runner/dispatcher.ts:339-343` | `TData = unknown` with `ok` discriminant | Closed discriminant, correctly modeled | **F-05** (cast is in the *builder*, not the union) |
| `FinanceNightContext` | `engine/finance/night-context.ts:18-28` | Fully named fields, no index signature | Correct closed interface — the model example | — (positive) |
| `ToolResultCode` | `tools/tool-codes.ts:47-51` | Closed literal union | Correct closed union | **F-03** (narrowing seam casts) |

`TickSystemContext.seed?: unknown` is the clearest seam error. Because the
field is closed and named, it should be `readonly seed?: string`; instead, **27
call sites** repeat the identical `typeof … === 'string'` fallback, e.g.:

- `engine/agronomy.ts:522`, `engine/bees.ts:738`, `engine/events.ts:234,570`,
  `engine/finance-system.ts:89`, `engine/labor-system.ts:569`,
  `engine/livestock.ts:345`, `engine/machinery-system.ts:134`,
  `engine/market-system.ts:128`, `engine/scheduler/index.ts:1250`,
  `engine/supply-shocks.ts:320`, `engine/systems.ts:120`,
  `engine/weather.ts:931` — all
  `typeof context.seed === 'string' ? context.seed : 'farmbench'`.
- `tools/livestock/registry-livestock-bees-actions.ts:1310` and many sibling
  tool registry files repeat `typeof context?.seed === 'string' ? … : 'farmbench'`.

Note the contrast with `runner/observability.ts:360,390`, which uses
`context.seed` directly in template strings without a guard — that is a
*different* context type with a required `seed: string`, confirming the
intended closed shape exists elsewhere in the codebase.

**Proposed classification fix (F-07):** type the field as `readonly seed?:
string` on `TickSystemContext` and introduce one accessor that applies the
`'farmbench'` default, then replace the 27 duplicated ternaries with calls to
it. This is a type tightening plus de-duplication; it must not change the
runtime default. The `systemContext` construction at `engine/tick.ts:83-86`
already spreads a caller-supplied context, so the field's source must be audited
before narrowing (the seed is currently supplied as a string in practice).

## 2.3 Open bags that are cast instead of guarded

| Site | Current construct | Correct seam treatment |
|---|---|---|
| `engine/profit-opportunities.ts:534` | `state.extendedSystems as unknown as Record<string, unknown>` | Local `Record<string, unknown>` view of an intentionally open bag; acceptable, but replace the double-cast with a typed view helper (F-08). |
| `tools/registry/markets-tool-sell-spot.ts:66,72,76,84` | `state as unknown as Record<string, unknown>` + nested `as Record<string, unknown>` after `typeof === 'object'` | Use one shared `isRecord` type guard after the `typeof` check, removing the repeated casts (F-08/F-10). |
| `runner/dispatcher.ts:1298` | `(args as { id?: unknown })?.id === 'bait-lease'` | Guard with `isRecord(args)` then bracket access `args['id']` (F-10). |
| `runner/dispatcher.ts:1354-1358` | `typeof args === 'object'` then `(args as Record<string, unknown>)['reflect']` | Replace the redundant cast with `isRecord(args)` (F-10). |
| `cli/commands/run.ts:97-119`, `cli/commands/smoke.ts:39` | `(parsed['provider'] as string \| undefined)` etc. on `Record<string, string \| number>` | Typed option accessors that check `typeof` (F-11). |
| `engine/crop-zone-commit.ts:118,139,229,329,333,346-374,433` | `effectData['cropId'] as string`, `as number`, `as boolean` on an open effect bag | `typeof` + `Number.isFinite` guards before use (F-10). |
| `tools/registry/{advanced-systems,finance-credit,logistics,programs}.ts` | `(input['loggedActions'] as unknown[])`, `(input['documents'] as unknown[])` | Element-level `isRecord` guard on the array members (F-10). |

## 2.4 Caught values are their own seam

A caught value is `unknown` by construction. It is **not** an open bag to be
cast: `lat.md/error-model.md:43` and `lat.md/design-decisions.md:66` require
`errorMessage` as the single audited `unknown`-to-`string` extraction. The 5
`(error as Error).message` casts and 34 inline duplications are classified in
[step-3](step-3-normalize-unknowns.md) as the highest-severity findings.

## 2.5 What is already correct (do not change)

- `verifySealedRunResultRecord` runtime guard plus the single documented
  `asRunResultRecordView` assertion (`runner/results.ts:408-420`) — a closed,
  version-discriminated shape with one audited assertion point.
- `JSON.parse(...) as unknown` (`engine/state/canonical.ts:65`) — safe decode
  into `unknown` before validation.
- `requireToolResultCode` / `canonicalToolCode` / `classifyToolError` in
  `tools/tool-codes.ts` — the registry-backed boundary; only the trailing casts
  are candidates for type-predicate narrowing (F-03).
- `as const` on all literal vocabularies (647 uses) — the foundation of the
  closed unions pinned in tests.
