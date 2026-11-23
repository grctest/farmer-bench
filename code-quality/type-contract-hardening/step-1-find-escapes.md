# Step 1 — Find escapes

Scan `src/` and `tests/` for `any`, `!` non-null assertions, `as` casts, and
`@ts-ignore` / `@ts-expect-error` comments. This document records a
source-verified inventory; it proposes no edits.

## 1.1 `any` — none in code

| Pattern | `src/` | `tests/` | `scripts/` |
|---|---|---|---|
| `: any`, `<any>`, `any[]`, `as any`, `Record<…, any>` | 0 | 0 | 0 |
| English word "any" (comments/identifiers) | ~107 | 66 | 1 |

Every `any` match in the codebase is the English word in a comment or an
identifier (`anyCrop` in `engine/crop-zones.ts:977`, `anySpecies` in
`engine/food-safety.ts:71`, `AbortSignal.any` in `providers/ollama.ts:76`). There
is no `any` *type* to harden. This is a strong positive: import regressions to
`any` would already be caught by the test-level `expectTypeOf(x).not.toBeAny()`
guards described in [step-5](step-5-add-type-guards.md).

## 1.2 Suppression comments — one intentional, zero blanket

- `tests/unit/core/ids.test.ts:33` —
  `// @ts-expect-error A field ID cannot be used where a machine ID is required.`
  This is a *negative* type test proving the branded ID types reject a
  cross-domain assignment. It is the correct use of `@ts-expect-error` (it
  fails the type gate if the error ever disappears) and should be **kept**.
- `@ts-ignore`: **zero** across `src/`, `tests/`, and `scripts/`.

## 1.3 Non-null assertions — zero in `src/`, 48 in `tests/`

A regex scan for an identifier followed by `!` and a delimiter (`.`, `[`, `(`,
`,`, `;`, `)`, `]`, whitespace) found **0** hits in `src/` and **48** hits in
`tests/`. Representative clusters:

| File | Count | Typical construct |
|---|---|---|
| `tests/unit/engine/wave-i-certifications-programs.test.ts` | 14 | `organic!`, `program!`, `field!` — `.find()` results asserted present |
| `tests/unit/engine/sprayer-hygiene.test.ts` | 12 | `hygieneFor(clean)!.machines[0]!` — optional helper + array index |
| `tests/unit/engine/v3-crossfile-impl.test.ts` | 5 | `entry!.tool.invoke(...)` — registry lookup asserted present |
| `tests/unit/engine/v3-crossfile-impl2.test.ts` | 7 | `machine!.machineId`, `machine!.condition` |
| `tests/unit/engine/v3-finance-wiring.test.ts` | 3 | `entry!.tool.invoke(...)` |
| `tests/unit/engine/p2-observation-market-paths.test.ts` | 8 | `state.reputation!`, `fields[0]!`, `label!` |
| `tests/unit/agent-readiness-v2-p2-crossfile.test.ts` | 1 | `findTool('sell_product')!.invoke(...)` |

These are test-fixture conveniences, not production escapes. The project
already has `firstOrThrow` (`core/first.ts`) as the named alternative for
"missing first element" bugs (`lat.md/core-primitives.md:35`). See
[step-2](step-2-classify-seam.md) and finding **F-06** for the proposed
replacement strategy.

## 1.4 Casts — concentrated and mostly justified

| Cast family | `src/` | `tests/` | Assessment |
|---|---|---|---|
| `as const` | 647 | — | Correct: freezes literal vocabularies. Keep. |
| `as unknown as` | 4 | 87 | Double-casts; audit each (see below). |
| `as Record<string, unknown>` | 64 | — | Open-bag narrowing after `typeof === 'object'`; candidate for a shared type guard. |
| `as unknown[]` | 9 | — | Open-bag tool inputs (`loggedActions`, `documents`); candidates for element guards. |
| `as string` / `as number` / `as boolean` | 196 | — | Mix of safe fixture defaults and open-bag/CLI narrowing. |
| `as ToolResultCode` / `as ToolFailureData` / `as ToolEnvelope<TData>` | 6 | — | Discriminant-boundary casts; see [step-4](step-4-narrow-unions.md). |
| caught-value casts (`error as …`) | 15 | — | Highest severity; see [step-3](step-3-normalize-unknowns.md). |

The four `as unknown as` casts in `src/` are:

- `engine/profit-opportunities.ts:534` — `state.extendedSystems as unknown as
  Record<string, unknown>` (open-bag view).
- `tools/registry/markets-tool-sell-spot.ts:66,76` — `state as unknown as
  Record<string, unknown>` and `state.extendedSystems as unknown as
  Record<string, unknown> | undefined` (open-bag views).
- `runner/results.ts:419` — `record as unknown as RunResultRecord`, documented
  at `:408-415` as "the single audited assertion point for the disjoint
  `schemaVersion` literal" and explicitly coupled to the runtime guard in
  `verifySealedRunResultRecord`. **Keep; this is the intended pattern.**
- `engine/state/canonical.ts:65` — `JSON.parse(encoded) as unknown` — the safe
  first step of a decode (parse into `unknown`, then validate). **Keep.**

The 87 `as unknown as` casts in tests are fixture coercions
(e.g. `tests/unit/engine/apiary-hive-management.test.ts:429`
`{ cropId: 'canola' } as unknown as CropStand`). They are test-only and are
addressed as a lower-severity hygiene item (**F-06**).

## 1.5 Scan commands (reproducible, read-only)

```sh
grep -rEn "@ts-ignore|@ts-expect-error" src tests scripts --include='*.ts'
grep -rEn ": any\b|<any>|as any|any\[\]|\bany>" src tests --include='*.ts'
grep -rnP '[A-Za-z0-9_$\)\]]![.\[\(,;\)\]\s]' src tests --include='*.ts'
grep -rEn "as unknown as" src tests --include='*.ts'
grep -rEnE "\b(e|err|error|cause|caught|thrown|reason)\s+as\b" src --include='*.ts'
grep -rEn "instanceof Error.*\.message.*String\(" src --include='*.ts'
grep -rln "Compile-time type contracts" tests --include='*.ts'
```

`rg` was not available in the audit environment; GNU `grep -E`/`grep -P` were
used instead. No command modified the repository.
