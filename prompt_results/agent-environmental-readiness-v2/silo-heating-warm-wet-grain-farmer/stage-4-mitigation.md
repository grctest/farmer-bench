# Stage 4 — Mitigation

Does aeration or drying change the persisted conditions enough to clear the
heating flag?

## Evidence matrix

| Capability | Wired? | Source | Evidence class |
| --- | --- | --- | --- |
| Drying tool changes moisture | Yes | `src/farmbench/engine/drying.ts` (drying entry points) | source-verified |
| `manage_storage` enabling tool | Yes | `observe-views-slices.ts:206-207` | source-verified |
| Wet-holding hours advance | Yes | `storage-logistics.ts:809-815` | source-verified |
| Aeration/ventilation feeds heating predicate | Partial: grain aeration lowers `moisturePct` (a predicate input); root-cellar `ventilationOn` is not read | `src/farmbench/engine/drying.ts:1712-1839`; `market-system.ts:550-558` | source-verified |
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

Enhancement pass correction: the last sentence is wrong for grain aeration.
`manage_storage action=aerate` calls `aerateGrainLot`
(`src/farmbench/engine/drying.ts:1712-1839`), which lowers the lot's persisted
`moisturePct`, so aeration *can* clear the heating flag through the moisture
term. `ventilationOn` is a root-cellar field
(`src/farmbench/engine/state/storage-state.ts:260-265`) and root lots skip the
grain heating path, so it is not the grain aeration control. FB-SH-03 is
invalidated; the temperature hardcode (FB-SH-02) remains.
