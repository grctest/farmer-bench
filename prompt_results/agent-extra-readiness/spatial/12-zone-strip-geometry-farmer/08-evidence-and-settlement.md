# Stage 8 — Evidence and settlement

Geometry correctness is verified at helper level and in source; agent-facing evidence is incomplete. `[SOURCE][RUNTIME]`

## Verified

- Proportional 70/30 row shares, largest-remainder leftovers, 20-row headland exclusion, `[]` for a squeezed zone (stage 2–5). `[RUNTIME]`
- `row * cols + col` indexing, layer hashing, zone signature caching and two live callers (stages 6–7). `[SOURCE]`
- `bun test tests/unit/engine/crop-zones.test.ts` 12/12 and `tests/unit/engine/grid-tick-wiring.test.ts` 17/17. `[RUNTIME][ARTIFACT]`

## Open

- Zero-row zone throws in `zoneMean`/`cachedZoneMean` and can break `get_grid_status` (F1, High).
- No strip ranges/counts/headland rows in the tool payload (F2).
- Prompt wording mismatch (F3), empty-input fail-closed helpers (F4), no full-season uneven-zone tool trace (F5).

## Fix order

F1 (neutral empty zone) → F2 (tool telemetry) → F4 (empty-input policy) → F5 (season regression) → F3 (prompt wording). See [findings-and-fixes.md](findings-and-fixes.md).
