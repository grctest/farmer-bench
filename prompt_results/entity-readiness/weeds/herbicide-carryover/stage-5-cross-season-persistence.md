# Stage 5 - Cross-season persistence

Verdict: **Fully functional** (source-verified; HC-01 Low). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Tick persistence | Written every tick | Field patch carries the decayed value | `src/farmbench/engine/agronomy.ts` (1543) |
| Phase persistence | Not phase-gated | Decay runs in the agronomy system on every phase | `agronomy.ts` (1465-1469) |
| Year boundary | No reset | Plain persisted number; only decay and spray modify it | `soil.ts#decayHerbicideCarryover` (1324-1343) |
| Invariant | Bounds survive reload | `assertFieldChemicalState` | `src/farmbench/engine/state/invariants.ts` (629-650) |
| Second season | Consequence | Plant-back gate, planting fitness and harvest yield read the same value | `field-work.ts` (320-360); `crop-completion.ts` (830); `yield.ts` (377) |
| Snapshot | Serialised | Number on the field record | `state/field-state.ts` (118) |

## Trace

A year of spraying leaves residue that decays over the off-season but survives the boundary; the next planting reads it. The gate's elapsed clock is `nowOrdinal - lastChemicalOrdinal` across years, so a spray in the previous year still counts. The one edge case is a state with carryover but no spray order (HC-01).

## Findings

### HC-01 - Plant-back elapsed defaults to zero when no spray order exists (Low)

- Severity: Low. Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/field-work.ts` (323-342).
- Why: `elapsed = lastChemicalOrdinal === undefined ? 0 : nowOrdinal - lastChemicalOrdinal`. With seeded or migrated carryover and no completed spray order, every day reports `elapsedDays: 0`, so the gate stays closed until decay rounds `requiredDays` to 0 (about 70 days at 0.25 and 3% OM). The rejection's `advance_one_day` does eventually resolve it through decay, but the stated reason ("interval has not elapsed") never updates.
- Fix: when no spray order exists, fall back to `plantBackAppliedDay`/`plantBackUntilDay` or to the day the carryover was last stamped, or report `elapsedDays: null` with a distinct code and the decay-based days-to-clear.
- Positive regression: seeded carryover 0.25 with no spray order -> the rejection reports the decay-based days to clear and advancing days reduces it.
- Negative regression: a normal spray order keeps the current elapsed computation and the gate opens exactly at `requiredDays`.

## Regression scenarios

- Positive: save at day 365 with carryover 0.3, reload -> day 10 of year 2 still gates planting with the same value.
- Negative: injected carryover 1.5 fails the invariant.
