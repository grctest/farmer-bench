# Stage 6 — Cost and NAV

Lay-up cost must be settled and balanced against damage avoided.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Tool cost | 8,500c repairs debit / cash credit | `src/farmbench/tools/registry/machinery-logistics.ts:1513-1529` |
| Night cost | Same 8,500c via `applyEffects` | `src/farmbench/engine/machinery-system.ts:2457-2474` |
| Night cash guard | **None** | `:2457-2474` (contrast tool `:1485-1491`) |
| Reversal cost | 8,500c | `src/farmbench/tools/registry/machinery-logistics.ts:1682-1698` |
| Damage avoided | Up to 8 condition points/night, resale-recomputed | `src/farmbench/engine/machinery.ts:1525-1542,276-306` |
| Capacity | 3,000 sq ft / 200 per implement = 15 | `src/farmbench/engine/infrastructure-assets.ts:148`; `src/farmbench/engine/scenario.ts:129-135` |
| Evidence class | source-verified | |

## Per-stage trace

- **Tool/schema:** lay-up/unlay/refuel.
- **Registration/availability:** all registered.
- **Handler:** tool path checks cash; the Night path posts unconditionally.
- **Engine mutation:** ledger and `finance.cashCents` written by both paths.
- **Scheduler/Night caller:** `applyMachineLayUp` on every freezing Night.
- **Persisted state/invariants:** ledger balance must equal `finance.cashCents`
  (`src/farmbench/engine/state/invariants.ts:210-214`); no invariant forbids negative cash.
- **Observation/alert:** cost stated in the notice message.
- **Ledger/NAV:** balanced double entry; resale loss avoided is the NAV benefit.
- **Source symbol file:line:** `src/farmbench/engine/machinery-system.ts:2457-2474`.
- **Evidence class:** source-verified.

## Verdict

**Partially functional.** The posting is balanced and the avoided damage usually dwarfs 8,500c, but the
automatic pass has no affordability check and no opt-out, and only 15 machines can be covered (F1/F4).
