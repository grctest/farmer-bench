# Step 1 — Find floating promises

Run the repository's authoritative gate and enumerate every promise-valued
expression statement. This document records the read-only audit result; no code
was changed and no check was made to pass.

## 1.1 The authoritative rule

`bun run floating-promises` executes
`scripts/check-floating-promises.ts` (invoked from `package.json:22`). The script
builds the repository's own TypeScript `Program` from `tsconfig.json`, then for
every non-declaration source file under the repo root (excluding
`node_modules`) visits each `ts.isExpressionStatement` node whose expression is
**not** a `ts.isVoidExpression` (`scripts/check-floating-promises.ts:24-32`). A
statement is reported when the compiler-resolved type has symbol/alias
`Promise` **or** any `then` property (`:33-37`). Matches are printed as
`floating promise: <path>:<line>:<column>` and set `process.exitCode = 1`
(`:52-57`).

The rationale is recorded in the file header (`:1-10`) and in
`lat.md/scripts-and-tooling.md#Static type and module gates`: Biome's nursery
`noFloatingPromises` resolves the synchronous `fast-check` `fc.assert` overload
first and produces false positives, so the compiler-resolved type is used
instead. `void promise` is the explicitly accepted fire-and-forget form.

Cross-check: `biome.json:10-29` does **not** enable `noFloatingPromises` at all
(not even as a warning); the custom script is therefore the only active gate.

## 1.2 Command output

```
$ export PATH="/workspace/.tools:$PATH"; bun run floating-promises
$ bun run scripts/check-floating-promises.ts
No floating promises found
EXIT:0
```

The same step inside the aggregate pipeline (`package.json:15`) also reached the
`floating-promises` stage without a floating-promise error; `bun run check` was
stopped only by the long-running `test` stage (see
[step-6-validation.md](step-6-validation.md)).

## 1.3 Enumeration

Reported floating promise-valued expression statements: **zero**.

Corroborating greps (read-only):

- `void` expressions in `src/**/*.ts`: 56 matches, **all** unused-variable /
  unused-parameter suppression (`void _ignored;`, `void context;`,
  `void seed;`, etc.) — examples `season/manifests.ts:40,134`,
  `engine/machinery-system.ts:576`, `tools/registry/observability.ts:783`.
  None is `void <promise>`; there is no deliberate fire-and-forget call in
  production source.
- `forEach(async` / `.map(async` / `addEventListener(..., async` /
  `setTimeout(async` in `src/**` and `scripts/**`: **zero matches**. These are
  the classic shapes a statement-only gate cannot see.
- `new Promise(...)`: three sites, all correctly consumed —
  `providers/transport.ts:73` is an element of a `Promise.race` that is
  `await`ed, `providers/session.ts:348` is `await`ed, and
  `runner/semaphore.ts:66` is `return`ed from `acquire()`.

## 1.4 Residual gap (proposed, not applied)

The gate is correct for what it checks but structurally narrow: it only
inspects `ExpressionStatement` nodes. A promise returned from an async callback
handed to an API that ignores it (`Array.prototype.forEach`, an event emitter,
or an event-handler registration) would not be an expression statement and
would pass CI. This is recorded as **F-04** in
[findings-and-fixes.md](findings-and-fixes.md) with a proposed secondary visitor
or a fixture test; Biome's nursery rule should stay disabled for the documented
reason.
