# Step 1 — Find escapes

Scan `src/` and `tests/` for `any`, non-null assertions (`!`), `as` casts, and
`@ts-ignore` / `@ts-expect-error`. Read-only: every result below comes from
text search of file contents; no compiler or test runner was invoked.

## 1.1 `any` — clean

No actual `any` *type* usage exists in `src/` or `tests/`. All 100+ `src`
matches for the word `any` are English prose in comments (e.g.
`runner/tool-validation.ts:32`, `core/rng.ts:516`, `core/canonical.ts:174`) or
identifiers; the only `tests` match is a comment at
`tests/property/engine/transaction-friction.test.ts:33`. This confirms the
prior "zero `any`" control still holds (see `findings-and-fixes.md`, TCH-11).

## 1.2 `@ts-ignore` / `@ts-expect-error` — clean

Exactly one suppression exists:

- `tests/unit/core/ids.test.ts:33` — `// @ts-expect-error A field ID cannot be used where a machine ID is required.`

This is a deliberate **negative** type contract for branded IDs and should be
kept. No `@ts-ignore` or `@ts-nocheck` exists anywhere.

## 1.3 Non-null assertions — `src` clean, `tests` not

`src/` has zero non-null assertions (search for an identifier/closing bracket
followed by `!.`/`![` returned nothing; all `![...]` hits are logical-NOT on
array literals, e.g. `engine/state/invariants.ts:1075`).

`tests/` still has roughly **49** non-null assertions concentrated in eight
fixture-heavy suites:

| File | Lines (representative) |
|---|---|
| `tests/unit/engine/sprayer-hygiene.test.ts` | 105, 108, 131, 134, 161, 164, 286, 289, 312, 315 (`hygieneFor(clean)!.machines[0]!`) |
| `tests/unit/engine/wave-i-certifications-programs.test.ts` | 54, 57, 59, 178, 186, 267, 276, 290, 336, 350, 361 (`organic!`, `program!`, `field!`) |
| `tests/unit/engine/p2-observation-market-paths.test.ts` | 58, 60, 135, 139, 149, 185 (`state.reputation!`, `fields[0]!`) |
| `tests/unit/engine/v3-crossfile-impl.test.ts` | 52, 82, 117, 124, 155 (`entry!.tool`) |
| `tests/unit/engine/v3-crossfile-impl2.test.ts` | 49, 55, 57, 63, 77, 202 |
| `tests/unit/engine/v3-finance-wiring.test.ts` | 139, 148, 311 |
| `tests/unit/engine/agent-readiness-wave-f.test.ts` | 145, 165, 166, 237 |
| `tests/unit/agent-readiness-v2-p2-crossfile.test.ts` | 201 (`findTool('sell_product')!.invoke`) |

The project already ships a named alternative, `core/first.ts#firstOrThrow`
(cited in `lat.md/core-primitives.md:35`), so these do not need new machinery.
Tracked as **TCH-04**.

## 1.4 `as` casts — the live surface

Counts from current source:

| Construct | `src/` | `tests/` | Notes |
|---|---|---|---|
| `as Record<string, unknown>` | 70 | — | Up from 64 at the prior audit; see TCH-06 |
| `as unknown as` | 7 | 98 (64 files) | Test fixture double-casts grew from ~87 |
| `as keyof typeof …` | 19 | — | Closed-key-set lookups; TCH-07 |
| field-level casts in envelope factory | 2 | — | `dispatcher.ts:618`, `:859`; TCH-03 |
| caught value cast to `Error` | 0 | — | Prior high-severity pattern is gone |

Representative `src` double-casts:
`runner/results.ts:432` (documented audited assertion point — keep),
`runner/run-provenance.ts:80`,
`tools/registry/advanced-systems.ts:1132,1236`,
`tools/registry/markets-tool-sell-spot.ts:66,76`,
`engine/profit-opportunities.ts:534`.

Representative test double-casts: `tests/unit/engine/**` fixture builders, e.g.
`apiary-hive-management.test.ts:429` (`{ cropId: 'canola' } as unknown as CropStand`).

## 1.5 Conclusion for this step

- The classic escapes (`any`, `@ts-ignore`, caught-`Error` casts) are absent.
- The remaining escape surface is (a) casts on `unknown` records/arrays in
  `src/`, (b) field-level casts in the envelope factory, and (c) test-side
  non-null assertions and double-casts.
- Each is classified by seam in [`step-2-classify-seam.md`](step-2-classify-seam.md)
  and folded into ranked fixes in [`findings-and-fixes.md`](findings-and-fixes.md).
