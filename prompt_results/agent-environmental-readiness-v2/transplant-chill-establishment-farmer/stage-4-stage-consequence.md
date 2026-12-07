# Stage 4 — Stage consequence

Does a chill-reduced population change stand quality and eventual grade through
the planting settlement path?

## Evidence matrix

| Link | Wired? | Source | Evidence class |
| --- | --- | --- | --- |
| Health factor → planter population | Yes | `src/farmbench/engine/crop-completion.ts:922-934` | source-verified |
| Bonus → seed quality | Yes | `src/farmbench/engine/crop-zone-commit.ts:280-288` | source-verified |
| Population → yield potential | Yes | `src/farmbench/engine/yield.ts:12-23` via `crop-zones.ts:483-501` | source-verified |
| Yield → value/NAV | Yes | `crop-zones.ts:542-556`, `crop-valuation.ts:60,93` | source-verified |
| Clearance of one-shot markers | Yes | `crop-completion.ts:1210-1213`, `transplants.ts:92-115` | source-verified |

## Per-stage trace

- **Tool/schema:** planting work order settlement.
- **Registration/availability:** core planting.
- **Handler:** `applyFieldOperationCompletion` (`crop-completion.ts`),
  `yieldPotential` (`yield.ts:17`).
- **Engine mutation:** stand `populationFactor`, `yieldPotentialPerAcre`.
- **Scheduler/Night caller:** planting completion.
- **Persisted state/invariants:** population factor bounded
  (`crop-zones.ts:392-400`).
- **Observation/alert:** stand readout.
- **Ledger/NAV:** yield × price.
- **Source symbol:** `yieldPotential` (`yield.ts:17`).
- **Evidence class:** source-verified.

## Assessment

Fully functional: a chill-reduced health factor lowers planter population,
which lowers yield potential and therefore value. Markers are cleared after use
so the bonus cannot compound.
