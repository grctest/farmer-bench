# Stage 3 - Advisory separation

Verdict: **Partially functional** (source-verified; WR-01 Medium). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Projection exists | Multi-season wrapper over the spray-time update | `projectResistanceTrajectory` loops seasons x same-mode uses calling `resistanceFactorAfterSpray` | `src/farmbench/engine/pests.ts#projectResistanceTrajectory` (1192-1225) |
| Published | Documented as the multi-season calculator | `lat.md/precision-agronomy.md` calls it a hypothetical multi-season calculator, not settled state | `lat.md/precision-agronomy.md` (Pest pressure section) |
| Callers | At least one reader | **None in `src/`, `tests/` is out of scope** | `grep -rn projectResistanceTrajectory src/farmbench` returns only the definition |
| Settlement | Must not be credited as settlement | It is not; `fieldMoaResistance` calls `resistanceFactorAfterSpray` directly and never the projection | `agronomy.ts` (620-730) |
| Prior claim | "WD-02 corrected" | Contradicted: the note says the projection reaches settlement via `fieldMoaResistance`, which is false | prompt implementation notes vs `agronomy.ts` |

## Trace

The resistance state is live and settled; the *projection* of future resistance is a pure helper with zero callers. An agent cannot ask "what will my resistance be in three seasons?" through any tool. The projection is not settlement, and it is not even advisory output - it is unreachable. That is the gap: either wire it to `scout_field`/`get_field_status` as an advisory block, or remove it.

## Findings

### WR-01 - Multi-season resistance projection has no caller (Medium)

- Severity: Medium (partial mechanic / hidden cross-season consequence). Evidence class: source-verified.
- Where: `src/farmbench/engine/pests.ts#projectResistanceTrajectory` (1192-1225); the only callers are none (`agronomy.ts#fieldMoaResistance` does not import it).
- Why: the published multi-season projection is unreachable, so the agent cannot see the compounding consequence of repeated same-mode use; the current implementation note incorrectly says it reaches settlement.
- Fix: expose it as an advisory field in `scout_field` and `get_field_status` (label `basis: 'advisory-projection'`, `settlementInput: false`) or delete it and correct the note.
- Positive regression: scout a field with two same-mode passes -> the advisory trajectory is present, monotonically non-decreasing, and the settled resistance matches the first season of the trajectory.
- Negative regression: a fresh field -> trajectory starts at 0 and no settlement reads it.

## Regression scenarios

- Positive: projection output is bounded 0..1 and labelled advisory.
- Negative: no ledger, quality or invariant path imports the projection.
