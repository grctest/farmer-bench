# Stage 6 - Quality of service and enabling-tool gates

**Claim under test:** a no-till field rejects the hire or the till work order specifically; trafficability and wet/frozen gates stay live; residue/mulch credit consequences remain; the observation names the next enabling tool; and a caller field label cannot override persisted no-till state.

## Verdict: Partially functional (`TL-02`, Low `TL-10`)

The no-till refusal is real and non-destructive on both paths. The seedbed-quality stamp is missing because the order has no `till_soil` effect data.

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Immediate no-till refusal | `hire-contractor.ts:298-309` (`TILLAGE_SYSTEM_CONFLICT`, `set_tillage_system`) | source-verified | Pass |
| Booked no-till skip | `src/farmbench/engine/coop-system.ts:1076-1099` - booking removed, no charge, specific notice | source-verified | Pass |
| Direct work-order no-till gate | `src/farmbench/tools/registry-work-orders.ts:531-540` | source-verified | Pass |
| Trafficability/frozen gate | `hire-contractor.ts:310-324`; `src/farmbench/engine/soil.ts:464-474` | source-verified | Pass - frozen is `<2C` |
| Booked untrafficable deferral | `coop-system.ts:1100-1138` | source-verified | Pass - defers up to 3, then forfeits |
| Residue/mulch effects | `src/farmbench/engine/crop-operations.ts:1822-1930` | source-verified | Pass |
| Seedbed quality stamp | `crop-operations.ts:1895-1902` needs `tillEffect` | source-verified | Fail (`TL-02`) |
| Caller label cannot override no-till | `tillage-policy.ts:86-102` reads persisted field policy | source-verified | Pass |
| Settlement fault notice | `coop-system.ts:1217-1219` -> `deferAwaitingEnablement` `:924-964` says `plant_field` | source-verified | `TL-10` (Low) |

## Trace

- **Public tool/action.** `hire_contractor { service: 'till' }`, `start_work_order` (till).
- **Registration and availability.** M/A/E.
- **Handler.** Immediate gate and effect; booked spec.
- **Engine mutation.** `applyFieldOperationCompletion`.
- **Scheduler/Night caller.** Settlement.
- **Persisted state and invariants.** Field residue/compaction/soil.
- **Observation and alerts.** Field state; booking row.
- **Ledger/NAV.** Stage 9.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `TL-02` (Medium), `TL-10` (Low).
