# Stage 3: Weigh sessions

Whether completing a weigh session produces a seeded, species-aware reading that updates the herd's average weight without letting a caller invent performance.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | `manage_herd_work action=weigh sessionId` (`tools/registry/herd-work.ts:153-163`). |
| Reachable | Verified | Session must exist, be `weigh`, incomplete, due, with enough phase hours (`engine/herd-work.ts:324-338`). |
| Executed | Verified (symbol) | `runWeighSession` (`:318-400`). |
| Effective | Verified | Seeded noise `0.97..1.03` around persisted `avgWeightKg` or species `DEFAULT_CULL_WEIGHT_KG` (`:339-351`; `engine/livestock-breeding.ts:116`). No caller weight is read. |
| Observable | Verified | Returns `avgWeightKg`, hours, chore count and capacity-bound flag. |
| Settled | Verified | Persists `avgWeightKg` and seeds or appends BCS history (`:354-388`; untracked herds are passed `[]` and seeded, `livestock-depth.ts:155-161`). |
| Repeatable | Verified | A completed session returns `ALREADY_CONTAINED` (`:329`). |

## Trace

- Public tool/action: `manage_herd_work action=weigh`.
- Registration/availability: livestock domain; operator gate.
- Handler: `runWeighSession`.
- Engine mutation: `herd.avgWeightKg`, `conditionScoreHistory`.
- Scheduler/Night caller: none.
- Persisted state/invariants: herd weight and BCS buffer (≤ 14).
- Observation/alert: session completion.
- Ledger/NAV: overtime charge only beyond the phase chore cap.
- Source symbol: `src/farmbench/engine/herd-work.ts#runWeighSession`.
- Evidence class: source-verified.

## Verdict

Fully functional (enhancement pass). The reading is seeded and species-aware, and a weigh session seeds or refreshes the BCS buffer even for an untracked herd (`engine/herd-work.ts:357-364`; `engine/livestock-depth.ts:155-161`), so the former HW-05 finding is invalidated. Downstream auction/processor valuation was not runtime-probed.
