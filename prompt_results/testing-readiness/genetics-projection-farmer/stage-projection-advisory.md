# Stage: projection is advisory

Traces `projectHerdStructure` and `survivorsAfterDays` to their callers.

## Evidence matrix

| Stage gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | No live tool exposure | `replacementPressureView` has no caller in `src/farmbench`; the genetics status read (`registry-livestock-depth.ts:970-972`) publishes `replacementTargetForHerd` fields, not `projectedHead`. | source-verified |
| Reachable | Yes | `replacementPressureView` builds it from persisted herds (`livestock-genetics.ts:648-723`). | source-verified |
| Executed | Tests/engine only | Called from `replacementPressureView` (`livestock-genetics.ts:694-698`), which has no live caller. | source-verified |
| Effective | No mutation | Returns snapshots only (`livestock-genetics.ts:407-420`). | source-verified |
| Observable / recoverable | Yes | `projectedHead`, `replacementRate`, `basis` returned (`livestock-genetics.ts:712-722`). | source-verified |
| Settled / durable | N/A | Writes nothing. | source-verified |
| Repeatable / economical | Yes | Pure function of inputs. | source-verified |

## Trace

- **Handler/caller:** `replacementPressureView` (`livestock-genetics.ts:648-723`) is the only caller of `projectHerdStructure` besides its definition (grep shows `390` and `694` only).
- **survivorsAfterDays:** defined `calibrated-livestock.ts:163-172`, used only by `cohortSurvivorProjection` (`175-192`), which is re-exported from `livestock.ts:4-9` and has no live caller in `src/farmbench`.
- **Mutation:** none. No ledger, inventory or herd write.

## Result

The projection helpers are advisory: they return numbers and never post state. **Stage fully functional** for the tested property; the view is currently unexposed (no caller), so no projected number reaches an agent. The documentation already states `survivorsAfterDays` is planning-only and not the settlement authority (`livestock.md` Herds; `livestock-systems.md` Nutrition and growth).
