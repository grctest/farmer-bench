# Stage 2 - What it actually does versus what it only records

**Claim under test:** the hire completes a real field operation, changes drainage/trafficability state on the named field, and persists it - not a booked-cost record with a claimed benefit; a path that charges 12,000-30,000c/acre while leaving soil water state untouched is flagged.

## Verdict: Partially functional

The immediate path installs a real, durable tile system. The booked path can charge without installing (`TD-01`). The hire also always installs the default system, ignoring field condition and any design arguments (`TD-05`).

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Immediate install effect | `hire-contractor.ts:1047-1059` -> `src/farmbench/engine/coop-system.ts:724-761` -> `src/farmbench/engine/tile-drainage.ts:161-168` | source-verified | Pass - `installTile` sets `tileInstalled`/`tile` |
| Durable field state | `src/farmbench/engine/tile-drainage.ts:30-68` (FieldDrainage), consumed at `:180-200` and `src/farmbench/engine/agronomy.ts:1489` | source-verified | Pass |
| Booked install effect | `src/farmbench/engine/coop-system.ts:864-868` | source-verified | Pass when install succeeds |
| Booked install failure | `coop-system.ts:736-737` returns `null` on already-tiled or frozen; `:866` returns unchanged state; `:1239-1279` still charges and +2 | source-verified | Fail (`TD-01`) |
| Freeze/already-tiled gate at hire | `hire-contractor.ts:325-340` | source-verified | Pass at booking time only |
| Default design used | `coop-system.ts:738`; `tile-drainage.ts:70-75` | source-verified | `TD-05` - design args are not read |
| Catalog cost discarded | `coop-system.ts:739,757-759` vs `hire-contractor.ts:1088-1100` charging `rate x acres` | source-verified | `TD-05` |
| Real relief reported | `coop-system.ts:1234-1238`; `tile-drainage.ts:254-267` | source-verified | Pass when installed |

## Trace

- **Public tool/action.** `hire_contractor { service: 'tiling', fieldId }`.
- **Registration and availability.** M/A/E.
- **Handler.** Immediate branch installs; booked branch writes spec.
- **Engine mutation.** `contractorTileInstallEffect` replaces the field's drainage record.
- **Scheduler/Night caller.** `settleDueContractorBookings`.
- **Persisted state and invariants.** `assertFieldDrainage` (`tile-drainage.ts`); booking invariants.
- **Observation and alerts.** Tile state published per field (`src/farmbench/engine/observe-views.ts:3009`); blowout/outlet through observability (`src/farmbench/tools/registry/observability.ts:2472`).
- **Ledger/NAV.** See stage 9.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `TD-01` (High), `TD-05` (Medium).
