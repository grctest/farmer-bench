# 12 — Zone-strip geometry farmer (agentic-readiness audit)

Lens: **uneven zone acreage maps to proportional cell strips with correct headland exclusion and zero-row neutrality** for a 365-day, fixed-seed (`--seed 1`) AI farmer.

Audit mode: **source-only** (per `_rerun/RULES.md`). The prompt suggests `bun run farmbench smoke` plus two test files as probes; the batch rules forbid runtime probes and test/check chains, so none were run. Runtime behavior is **not re-probed**; findings cite file/symbol pairs and live-caller chains.

## Verdict

**Partial.** `zoneStripsForField` is arithmetically sound: rows are apportioned by acreage with largest-remainder rounding, the last zone cannot absorb headland, leftover rows are left unassigned at the tail, and a zero-row zone returns `[]` and rolls up neutrally (1) without crashing. It is also live: `closeNightChunks` and `get_grid_status` both consume it.

The blocking problem is the **axis**: zone quality indexing splits the field into full-width **row bands**, while work-order coverage and zone progress use **column slices** ("zones split width, share length", `coverageColumnSlices`). The same zone therefore maps to different cells in the two subsystems, so per-zone `q_day`, nutrient and moisture means are attributed to the wrong cells.

Severity counts: **1 high, 1 medium, 2 low** (see `findings-and-fixes.md`).

## Documents

| Stage | Document |
|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) |
| 2. Proportional mapping | [02-proportional-mapping.md](02-proportional-mapping.md) |
| 3. Last-zone remainder | [03-last-zone-remainder.md](03-last-zone-remainder.md) |
| 4. Headland exclusion | [04-headland-exclusion.md](04-headland-exclusion.md) |
| 5. Zero-row neutrality | [05-zero-row-neutrality.md](05-zero-row-neutrality.md) |
| 6. Cell addressing | [06-cell-addressing.md](06-cell-addressing.md) |
| 7. Live caller | [07-live-caller.md](07-live-caller.md) |
| 8. Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) |
| Findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) |
| Verification notes | [verification.md](verification.md) |

## Design context used

- `lat.md/spatial-realism.md#Field zones`
- `lat.md/spatial-internals.md#Cell addressing and hashing`
- `lat.md/engine-support.md#Zones and spatial readers`
- `README.md`
