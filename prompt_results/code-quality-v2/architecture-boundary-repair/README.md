# Architecture boundary repair audit — index

Read-only audit of dependency direction, runtime import cycles, and unwired modules. Role: senior engineer restoring architectural integrity. Nothing was edited.

## Evidence legend

- **source-verified** — checked against current code/docs.
- **runtime-probed** — command actually run; exit code quoted.

## Steps

1. [Collect violations](step-1-collect-violations.md) — all architecture-gate outputs.
2. [Classify the edge](step-2-classify-edge.md) — layer violation vs cycle vs orphan.
3. [Apply the sanctioned fix](step-3-apply-fix.md) — includes **before/after import graph**.
4. [Preserve contracts](step-4-preserve-contracts.md) — barrels, tick registration, canonical order.
5. [Update documentation](step-5-update-documentation.md) — backlinks and wiki links.
6. [Validation](step-6-validation.md) — all gates + `lat check`.

[Findings and exact fixes](findings-and-fixes.md).

## Verdict

**FAIL**: `bun run cycles` exits 1 with a 71-engine-module strongly connected component, while `lat.md/design-decisions.md:75-81` asserts the runtime import graph is acyclic and `lat.md/code-quality-improvements.md:33` says all 15 gates are green. `bun run arch` and `bun run orphans` pass. `bun run check` exits 1 earlier at `file-size` on a stale baseline, so the cycle is currently masked in the aggregate command.
