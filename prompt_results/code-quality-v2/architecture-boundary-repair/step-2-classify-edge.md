# Step 2 — Classify the edge

Decide whether each reported edge is a true layer violation, a runtime cycle, or an unwired module.

## Runtime cycle — confirmed (source-verified)

A read-only Python scan of value imports (excluding `import type` edges) found a minimal two-module runtime cycle:

- `src/farmbench/engine/forage.ts:20` — `import { harvestQualityOverlay } from './crop-quality.ts';`
- `src/farmbench/engine/crop-quality.ts:22` — `import { FORAGE_STORAGE } from './forage.ts';`

`FORAGE_STORAGE` is a plain data constant (`forage.ts:101`), and `harvestQualityOverlay` is a function (`crop-quality.ts:732`). Both edges are value imports, so the cycle is real and is included in the 71-module SCC reported by `bun run cycles`.

Other short cycles found by the same scan (illustrative, not exhaustive):
`agronomy.ts → crop-completion.ts → crop-operations.ts → crop-haul.ts → state/invariants.ts → agronomy.ts`; `livestock-nutrition.ts → state/types.ts → bees.ts → specialty-contracts.ts → crop-quality.ts → forage.ts → livestock-nutrition.ts`.

A type-only edge `weather.ts → tick.ts` (`weather.ts:42` is `import type { TickSystem }`) is correctly **excluded** by the checker; it is not a violation.

## True layer violation — none observed

`bun run arch` passed with 307 engine files, so no engine source imports `tools`, `providers`, `runner`, `observe`, `persistence`, `season`, `validity` or `cli`. The engine denylist is at `scripts/check-architecture.ts:50-58`. Higher-layer upward edges remain computed-but-unenforced by design (`lat.md/architecture.md:7`), not a new violation.

## Unwired module — none observed

`bun run orphans` passed (491 layer files). `lat.md/architecture.md:15` names the crossing barrels (`engine/facade.ts#createRun`, `#endPhase`, `runner/dispatcher.ts#invokeTool`, `season/orchestration.ts#orchestrateSeason`); they are reachable.

## Backup-artifact gap (source-verified)

`scripts/check-architecture.ts:118-125` scans only `src/**/*` with regex `(?:\.new|\.bak|\.orig|\.save|\.tmp|~)$`. Tracked files `src/farmbench/engine/scheduler/machine-capability.ts.rio-tmp` and `src/farmbench/engine/soil.ts.liv-rio-tmp` end in `-tmp` (hyphen), not `.tmp`, and `tests/unit/v6probe-tests.tmp` lies outside `src/**/*`. All are tracked by git yet `bun run arch` passed — a gate blind spot (F3).

## Proposed changes

F1 (cycle repair), F3 (artifact pattern/scope) in [findings-and-fixes.md](findings-and-fixes.md).
