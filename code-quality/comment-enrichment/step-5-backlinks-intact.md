# Step 5 — Backlinks intact

**Goal:** every `// @lat:` / `# @lat:` line stays adjacent to the comment it
annotates and points at the same section after enrichment. Spec step 5.

## Backlink audit of the section-4 symbols (read-only)

The eleven backlinks attached to the audited symbols were extracted and each
target verified against `lat.md/` with a direct grep for the heading:

| Source file:line | Backlink | Target heading | Verified |
|---|---|---|---|
| `core/money.ts:4` | `[[core-primitives#Core primitives#Money and rounding]]` | `lat.md/core-primitives.md` "Money and rounding" | yes |
| `core/units.ts:5` | `[[core-primitives#Core primitives#Units]]` | `lat.md/core-primitives.md` "Units" | yes |
| `core/calendar.ts:1` | `[[core-primitives#Core primitives#Calendar]]` | `lat.md/core-primitives.md` "Calendar" | yes |
| `engine/tick.ts:13` | `[[design-decisions#Design decisions#Comparability contracts]]` | `lat.md/design-decisions.md` "Comparability contracts" | yes |
| `engine/tick.ts:14` | `[[simulation#Simulation core#Tick ordering]]` | `lat.md/simulation.md` "Tick ordering" | yes |
| `engine/run-config.ts:44` | `[[architecture#Architecture#Rulesets and comparability]]` | `lat.md/architecture.md` "Rulesets and comparability" | yes |
| `engine/run-config.ts:45` | `[[design-decisions#Design decisions#Realism behind data presence]]` | `lat.md/design-decisions.md` "Realism behind data presence" | yes |
| `engine/finance-system.ts:72` | `[[design-decisions#Design decisions#Hash order]]` | `lat.md/design-decisions.md` "Hash order" | yes |
| `engine/finance-system.ts:73` | `[[finance#Finance and capital#Night settlement]]` | `lat.md/finance.md` "Night settlement" | yes |
| `engine/observe.ts:1064` | `[[design-decisions#Design decisions#Hash order]]` | `lat.md/design-decisions.md` "Hash order" | yes |
| `tools/tool-codes.ts:20-21` | `[[error-model#Error model#Tool result codes]]`, `[[tool-domains#Tool domains#Result codes]]` | `lat.md/error-model.md` "Tool result codes"; `lat.md/tool-domains.md` "Result codes" | yes |
| `core/errors.ts:1` | `[[error-model#Error model#Error taxonomy]]` | `lat.md/error-model.md` "Error taxonomy" | yes |

Result: **all targets resolve**. (The design docs themselves also cite these
symbols, e.g. `lat.md/design-decisions.md:17,29,35` and
`lat.md/error-model.md:11,17`, so links are bidirectional at the concept level.)

## Why this matters for the proposed rewrites

Three findings specifically relocate or duplicate intent near a backlink:

- **F-04 (`createFinanceSystem`):** the hash-order contract is currently in the
  file header at `finance-system.ts:1-9`, while the `@lat:` hash-order backlink
  is at `:72-73` directly above a flat one-line symbol comment at `:74`. The
  proposed fix adds the Sync to the symbol comment *between* the existing
  backlinks and the function signature — it does **not** move the backlinks.
- **F-06 (`buildObservation`):** the `@lat:` hash-order backlink at
  `observe.ts:1064` is the only local clue that the function has a hash-order
  obligation. The proposed fix enriches the comment at `:1065` in place and
  names `compareCodeUnits` and the delegated builders; the backlink stays.
- **F-03 (`CANONICAL_SYSTEM_ORDER`):** two backlinks at `tick.ts:13-14` must
  remain above the JSDoc at `:15-17` even though the comment grows from three
  lines to a structured block.

## Rule for implementation (later, separate request)

1. Copy every `// @lat:` line verbatim; do not reorder multiple backlinks.
2. Do not add a second backlink to the same section: the project uses one
   comment per spec section.
3. If a symbol gains a Purpose/Owner/Sync block, insert it *below* the backlink
   so the backlink remains adjacent to the JSDoc it annotates.
4. Re-run the backlink-target grep above plus `lat check` after implementation.

## Tooling caveat

`lat check` could not be executed in this environment (no CLI on PATH; the lat
MCP tool returns "Check failed" and empty results for `lat locate`/
`lat section` on known sections). The direct grep audit above is the substitute
evidence; see [step-6-validation.md](step-6-validation.md).
