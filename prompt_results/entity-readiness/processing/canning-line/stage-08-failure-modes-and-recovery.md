# Stage 8 — Failure modes and recovery

## Verdict

Partially functional (source-verified). Every tested refusal is non-destructive and most codes are specific. The principal gaps are the missing idempotency key (F-03), incorrect or missing expiry recovery hints across outlets (F-05), and an undisclosed six-line-cap recovery path (documented here). The advertised sugar-beet path fails safely but is a dead capability (F-01).

## Evidence scenario

Seed `1`, ruleset `realism_v1`, default opening, 365-day horizon. Not runtime-executed.

## Evidence matrix

| Failure | Public tool / action | Validation / rejection | State effect | Next enabling path (current code) | Source symbol | Evidence | Result |
|---|---|---|---|---|---|---|---|
| Insufficient raw lot / missing source | `process_value_added_batch` | `UNKNOWN_ID` when lot or line missing; `INVALID_QUANTITY` when quantity <= 0 or unit unsupported | None | Obtain/harvest a supported raw lot, `get_inventory` | `value-added-processing.ts:950-1003` | source-verified | Pass (recovery hint not named) |
| Six-line cap | `build_processing_line` | `RECORD_CAP_EXCEEDED` at six owned lines | None | `decommission_processing_line` then `sell_structure`; tool description does not disclose cap | `value-added-processing.ts:798-800`; `tools/registry/value-added-processing.ts:90-112` | source-verified | Pass with undisclosed recovery path |
| Duplicate line of same kind | `build_processing_line` | `ALREADY_INSTALLED` before ledger | None | Use existing line / `decommission_processing_line` | `value-added-processing.ts:795-800` | source-verified | Pass |
| Caller-supplied price / grade | `process_value_added_batch`, `sell_direct`, `sell_product` | Price never read; `ignoredArgs` echoes price/grade keys | None; engine price used | None needed | `value-added-processing.ts:667-730`; `market-channels.ts:985-1000`; `markets.ts:1400-1425` | source-verified | Pass |
| Stale / expired finished lot | `sell_direct`, `sell_product`, `settle_specialty_contract` | `EXPIRED_PRODUCT` from `finishedGoodSaleGate` | None | **Wrong hint**: `sell_direct` says `get_food_safety_status`; specialty says `process_value_added_batch`; product omits it (F-05). Correct path is `dispose_expired_finished_good` after Night spoilage. | `market-channels.ts:915-930`; `markets-specialty.ts:1006-1020`; `markets.ts:1394-1398` | source-verified | **F-05 Medium** |
| Expired finished lot before Night has flagged it | `sell_direct`/`sell_product` then `dispose_expired_finished_good` | Sale gate computes expiry immediately and returns `EXPIRED_PRODUCT`; disposal requires `batch.spoiled === true` | None | The agent must wait for the Night pass or use the genuinely available path after Night. The refusal points at a tool that currently returns `PRECONDITION_FAILED` on that same day. | `value-added-processing.ts:675-690, 1396-1400` | source-verified | Medium recovery gap (covered under F-05) |
| Blocked lien sale / pledged source | `process_value_added_batch`, `sell_direct`, `sell_product` | `SALE_REQUIRES_LIEN_RELEASE` on pledged lot | None | Release the lien / pay off; direct path returns the enabling tool, product path returns code only | `value-added-processing.ts:988-991`; `market-channels.ts:854-862`; `markets.ts:230-245` | source-verified | Pass (hint parity limited) |
| Duplicate/replayed batch | `process_value_added_batch` | No duplicate guard; a replay is a new valid batch consuming more source | Second batch and second labour/energy charge | None; no request key (F-03) | `tools/registry/value-added-processing.ts:116-190`; `value-added-processing.ts:945-1245` | source-verified | **F-03 Medium** |
| Unsupported input / sugar beet tonne | `process_value_added_batch` | `INVALID_QUANTITY` (advertised alias but zero kg) | None | Convert/use potato or pumpkin; no valid path for tonnes without F-01 fix | `value-added-processing.ts:268-286, 1000-1003` | source-verified | **F-01 High** |
| Withdrawal / residue / unsound / hold | `process_value_added_batch` | `WITHDRAWAL_BLOCKED`, `RESIDUE_HOLD_ACTIVE`, `UNSOUND_LOT`, `lotGradeHoldQuarantineBlock` codes | None | `get_food_safety_status`, `get_health_status`, disposal path per code | `value-added-processing.ts:970-1015` | source-verified | Pass (except F-06 false-positive inheritance) |

## Recovery notes

- Rejections return the original `state`; no code path posts cash or mints inventory on any inspected refusal.
- Batch and line caps are hard guards in both the handler and the invariant hub, so a refused build/process cannot corrupt persisted state.
- The `dispose_expired_finished_good` tool can dispose either a postharvest graded lot or a processed finished good. It requires the Night pass to have set `batch.spoiled`; before that pass the sale gate may already call the lot expired while disposal returns `PRECONDITION_FAILED`. This same-day window should be closed by either making disposal evaluate the same expiry authority or returning `wait until night` explicitly.
- Recoverable paths for the six-line cap and duplicate build exist, but the refusal payload does not name them; adding `enablingTool: 'decommission_processing_line'` would reduce agent friction.

## Findings

- F-01, F-03, F-05 are the actionable defects for this stage.
