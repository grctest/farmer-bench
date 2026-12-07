# Stage 4 — Mitigation

Does aeration or drying change the persisted conditions enough to clear the
heating flag?

## Evidence matrix

| Capability | Wired? | Source | Evidence class |
| --- | --- | --- | --- |
| Drying tool changes moisture | Yes | `src/farmbench/engine/drying.ts` (drying entry points) | source-verified |
| `manage_storage` enabling tool | Yes | `observe-views-slices.ts:206-207` | source-verified |
| Wet-holding hours advance | Yes | `storage-logistics.ts:809-815` | source-verified |
| Aeration/ventilation feeds heating predicate | No | `market-system.ts:550-558` reads only moisture/temp const/hours | source-verified |
| Grain temperature read from lot in Night | No (fixed 25 C) | `market-system.ts:458,555` | source-verified |

## Per-stage trace

- **Tool/schema:** `manage_storage`, drying operations.
- **Registration/availability:** storage tools registered.
- **Handler:** drying engine.
- **Engine mutation:** drying lowers `moisturePct`; aeration sets
  `storageQuality.ventilationOn` for root lots.
- **Scheduler/Night caller:** market-system.
- **Persisted state/invariants:** moisture bounded 0..100.
- **Observation/alert:** heating flag clears only when the predicate's inputs
  change.
- **Ledger/NAV:** drying cost and reduced shrink.
- **Source symbol:** `siloHeatingRisk` (`storage-logistics.ts:1018`).
- **Evidence class:** source-verified.

## Assessment

Partially functional. Drying moisture can clear the moisture term, so drying is
a genuine mitigation. But the predicate's temperature is a hardcoded 25 C and it
ignores `ventilationOn`, so *aeration alone* cannot clear the heating flag even
though the readout suggests `manage_storage`. FB-SH-03.
