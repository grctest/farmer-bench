# Stage 3 — Weight-class advice

Gate: **Fully functional as advice**; no economic channel.

Does `weightClassAdvice` return a genuine sell/wait signal per weight class
rather than a constant?

## Evidence matrix

| Item | Value |
|---|---|
| Public tool/action | `manage_markets action=weight` |
| Handler | `weightClassAdvice` (`market-rhythm.ts:167-182`) |
| Engine mutation | none |
| Scheduler/Night caller | tool-only |
| Persisted state | `WEIGHT_CLASSES` (`market-rhythm.ts:35-38`); optional herd `avgWeightKg` |
| Observation/alert | `cls`, `advice`, `targetKg`, optional `enablingTool` |
| Ledger/NAV settlement | none |
| Source symbol | `src/farmbench/engine/market-rhythm.ts#weightClassAdvice` |
| Evidence | source-verified |

## Trace

Thresholds: cattle 450/620/800 kg, hog 90/120/145 kg. Logic
(`market-rhythm.ts:171-181`): below light → `wait`; below target → `finish`;
above heavy → `sell`; in target band → `sell`. This is a genuine per-class
signal, not a constant.

When a herd id is supplied, the tool uses persisted `avgWeightKg`
(`market-rhythm.ts:238-241`) and points at `send_to_processing` when advice is
`sell` (`271-273`). But the advice does not change the processor price or gate
(stage 8).
