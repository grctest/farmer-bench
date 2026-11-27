# Step 1 — Detect restatements

An AST-backed scan parsed all 616 non-artifact `src/farmbench/**/*.ts` files (TypeScript 6.0.3) and compared each declaration's leading JSDoc/line comment with its name. A comment was flagged when its first sentence was ≤45 characters and matched the symbol name (including "The <name>" and word-split camelCase forms).

## Result (source-verified)

**440** restatement candidates. This is a heuristic upper bound: some are terse but intentional one-liners, while others plainly fail the Purpose/Owner/Sync bar. Representative confirmed examples (all opened in source):

| File / line | Symbol | Current comment | Why it fails |
|---|---|---|---|
| `catalog/provisional.ts:26` | `provisional` | `/** Provisional. */` | Restates the name; no owner, no provenance rule. |
| `cli/commands/replay.ts:76` | `runReplay` | `/** Run replay. */` | Restates the name; no exit-code or read-only contract. |
| `engine/ancillary-income.ts:203` | `requireNonNegative` | `/** Require non negative. */` | Restates the name; no throw kind or range. |
| `engine/crop-quality.ts:38` | `clamp` | `/** Clamp. */` | No domain or range context. |
| `engine/crop-quality.ts:43` | `assertFinite` | `/** Assert finite. */` | No throw kind or caller contract. |
| `engine/care.ts:548` | `daysSince` | `/** Days since. */` | No clock basis or null-return meaning. |
| `core/units.ts:123` | `tonnesToKilograms` | `/** Converts metric tonnes to kilograms. */` | Correct but no unit constant / owner / sync obligation. |
| `engine/bees.ts:357` | `pollinationContribution` | `/** Returns pollination contribution score. */` | No unit/scale or consumer. |
| `engine/application-constraints.ts:124` | `refuse` | `/** Refuse. */` | No result-code or owner. |

## Explicitly not flagged (already good — do not rewrite)

- `core/money.ts:8-13` `Money` carries Purpose (type-distinct from physical quantities), Owner (`core/money.ts`) and Sync (safe integer cents, half-even helpers).
- `engine/clock.ts:3` `PHASES`, `:18` `PhaseWindow` and the `CANONICAL_SYSTEM_ORDER` comment at `engine/tick.ts:20-25` state owner and sync obligations.
- `core/errors.ts:1-19` `ERROR_CODES` carries the throw-kind convention plus Purpose/Owner/Sync lines.
- `catalog/water.ts:41` `waterSourceById` already has all three fields despite matching the heuristic.

Preserving these is required by `CONTRIBUTING.md:37` ("if a comment already carries intent, leave it and move on").
