# Stage 2 - Date arithmetic

Trace `infoNotExpired` and `offsetInfoDays` to see how validity is computed.

## Evidence matrix

| Check | Result | Source | Evidence class |
| --- | --- | --- | --- |
| Inclusive expiry boundary | Pass | `engine/info-state.ts:324-332` (`<=`) | source-verified |
| Fixed 365-day basis | Pass | `info-state.ts:329-330` | source-verified |
| `offsetInfoDays` exists and clamps at zero | Pass | `info-state.ts:335-344` | source-verified |
| Live caller of `infoNotExpired` | Many | `info-sensors.ts:161`, `imagery.ts:97`, `consultation.ts:1146`, `market-advice.ts:221`, `info-subscriptions.ts:128`, `info-advice.ts:222,411`, `machinery.ts:1006`, `observe-alerts.ts:2666`, `info-state.ts:245` | source-verified |
| Live caller of `offsetInfoDays` | One | `tools/registry/info-advice.ts:611` | source-verified |

## Trace

- `infoNotExpired(record, current)` returns true when `current <= expires` on the absolute 365-day line. An item expiring today is still current; it is stale only the next day. That is the documented inclusive rule.
- `offsetInfoDays` accepts signed offsets and clamps at absolute day zero; `addInfoDays` (unsigned) is the counterpart used to build expiry dates.
- The advice expiry predicate reuses the same function through `activeAdviceReads` (`info-state.ts:240-253`) and `staleRead`.
- No defect found: the comparison boundary matches the documentation, and both helpers have production callers (`offsetInfoDays` is used to reconstruct a provisional label day in advice delivery).
