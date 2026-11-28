# Verification log — spray treadmill

All entries produced in this re-audit against the current tree.

| Check | Method | Result | Evidence |
|---|---|---|---|
| `disposeRinsate` always charges 1,500¢ | source read + `d65e9624` diff | both branches charged; cap 24 | source-verified |
| `RESISTANCE_SAME_MODE_TRIP`/helpers called | source read | `agronomy.ts:333,393` | source-verified |
| `changeoverReason` unregistered-machine skip | source read | `registry-work-orders.ts:1468–1471` | source-verified |
| `BLOCKING_LABEL_REASONS` set (5) | source read | unchanged | source-verified |
| `assessWorkWindow` callers | grep of `src/` | observation tools only | source-verified |
| Residue persisted | source read | `crop-operations.ts:996–1002` | source-verified |
| PPE symbols | source read | `labour-compliance.ts` / `safety-system.ts` | source-verified |
| Owner exposure at dispatch | source read | `dispatcher.ts:1488–1497` | source-verified |
| `crop_damage` complaint emitted | source read | `community.ts:1006` | source-verified |

Provider-free; no workspace file outside the eight assigned folders modified.
