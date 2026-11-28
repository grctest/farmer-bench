# Stage 3 — Capital (lines)

**Verdict:** Fully functional. Processing and postharvest lines are built from catalog kinds, require cash, carry NAV-bearing structure and expose daily capacity.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Processing line catalog/build | `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES`, `#buildProcessingLine:502` | source-verified | pass |
| Postharvest line build | `src/farmbench/engine/postharvest.ts#buildPostharvestLine:320` | source-verified | pass |
| Public tools | `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries:22`; `crop-animal-expansion.ts#cropAnimalExpansionToolEntries:68` | source-verified | pass |
| NAV / condition / resale | `src/farmbench/engine/scoring.ts#computeDetailedNav:1484` | source-verified | pass |

## Complete trace

- **Exposed:** `build_processing_line` and `build_postharvest_line` each registered once; schema admits catalog `kind`.
- **Reachable:** cash prerequisite and catalog kind validation; unknown kinds are rejected before posting.
- **Executed:** handler → `buildProcessingLine`/`buildPostharvestLine` → persisted line with unique id, installed day and condition.
- **Effective:** daily capacity counters keyed by day and line; condition/resale value feed NAV; no duplicate ids found.
- **Observable/recoverable:** `get_value_added_status`/`get_postharvest_status` expose line ids and capacity; rejections non-destructive.
- **Settled/durable:** capital posts once to ledger/cash; lines survive ticks/year.
- **Repeatable/economical:** additional lines can be built if cash allows; payback unverified.
- No open finding in this stage.
