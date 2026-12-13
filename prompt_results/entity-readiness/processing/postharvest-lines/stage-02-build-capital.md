# Stage 2 - Build and capital

**Prompt claim.** Verify `buildProcessingLine` charges line-specificc from state, creates a NAV-bearing structure with an idempotence guard, and that a failed build posts nothing.

**Stage verdict: Present (via the post-harvest builder).**

The prompt names the value-added builder; the registered post-harvest tool calls `buildPostharvestLine` (`src/farmbench/engine/postharvest.ts:355-429`). The audited behaviour is the post-harvest one.

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Tool exposed once | `build_postharvest_line` (`crop-animal-expansion.ts:70-103`) | source-verified | PASS |
| Kind validated | `isPostharvestLineId` (`:80-82`) -> `UNKNOWN_PRODUCT` | source-verified | PASS |
| Repeat build refused before posting | `buildPostharvestLine` (`:366-369`) -> `ALREADY_INSTALLED` | source-verified | PASS |
| Eight-line cap | `:367-369` -> `RECORD_CAP_EXCEEDED` | source-verified | PASS |
| Cash gate | `:370-372` -> `INSUFFICIENT_FUNDS` | source-verified | PASS |
| Charge from state | equipment debit / cash credit at the line's capital (`:384-403`), cash recomputed (`:406-410`) | source-verified | PASS |
| NAV-bearing structure | `structures[]` entry with capacity, `condition: 100`, `resaleValueCents = capital` (`:411-424`) | source-verified | PASS - counted once in `computeNav` (`scoring.ts:824-831`) |
| Failed build posts nothing | `{ok:false}` returns the original state (`crop-animal-expansion.ts:95-102`) | source-verified | PASS |
| Persisted line record | `extendedSystems.postharvest.lines` (`:395-425`) | source-verified | PASS |
| Line condition is live state | `conditionPct: 100` written at build (`:378`), read at `:442`, never updated anywhere | source-verified | FAIL - PH-06 (dead maintenance state) |

## Trace

`build_postharvest_line` -> `buildPostharvestLine` -> kind/cap/cash guards -> ledger posting -> `structures[]` -> `extendedSystems.postharvest.lines[]` with id `POST-<year>-<n>`. The structure and line ids match, so the status readout and resale join work. No maintenance or wear path writes `conditionPct`, so the `line.conditionPct <= 0` refusal at `:442` is unreachable and resale value never changes.

## Findings

- PH-06 (Medium): line condition is dead state; no wear, repair or maintenance consequence.
