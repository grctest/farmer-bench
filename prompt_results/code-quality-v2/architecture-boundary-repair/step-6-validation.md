# Step 6 — Validation

All architecture gates are currently red; re-run them after each proposed repair.

## Commands and results

| Command | Result | Evidence |
|---|---|---|
| `bun run arch` | FAIL — `call-vet.ts → tools/registry-types.ts` | runtime-probed |
| `bun run orphans` | FAIL — `engine/livestock/call-vet.ts` | runtime-probed |
| `bun run cycles` | FAIL — 71-module SCC | runtime-probed |
| `bun run file-size` | FAIL — 12 files grew past baselines | runtime-probed |
| `bun run function-size` | FAIL — 12 functions > 800 lines | runtime-probed |
| `bun run check` | FAIL at `file-size` | runtime-probed |
| `bun run golden` | FAIL — catalog hash drift | runtime-probed |
| `node_modules/.bin/lat check` | PASS | runtime-probed |

## Proposed validation order

1. Refresh file-size baselines and split over-limit functions so `check` proceeds.
2. Fix `call-vet.ts` (import + wiring) → `bun run arch`, `bun run orphans`.
3. Relocate `FORAGE_STORAGE` → `bun run cycles`; repeat per edge until green.
4. Widen backup scan and remove tracked artifacts → `bun run arch`.
5. Run `bun run check`, golden/reference/API gates, and `lat check`.

Do not relax a gate, add a `void` suppression, or reorder system registration to reach green.
