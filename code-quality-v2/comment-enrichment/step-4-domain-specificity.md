# Step 4 — Domain specificity

Step 4 of the prompt: for physics, money, units and rule constants, state the
unit and calibrated/provisional status in the Sync line.

## 4.1 Already correct (verified)

- `core/units.ts:166-170` `GDD_FAHRENHEIT_PER_CELSIUS_DAY` — "scale factor 1.8,
  no offset", canonical GDD is C-days, never add 32. Matches
  `lat.md/core-primitives.md:23`.
- `core/money.ts:5-13` `Money` — integer cents, safe-integer range, half-even
  authority.
- `core/calendar.ts:3-30` — 365 days, no leap day, 4 phases, derived 1460 ticks.
- `engine/apiary-quality.ts:25-37`, `engine/crop-valuation.ts:5-18`,
  `engine/elevator.ts:19-35` — the values enriched in the prior audit still
  carry degrees C / fraction / cents-per-bushel units and calibrated vs
  provisional status.

## 4.2 Remaining unit/status gaps

| Symbol | File:line | Current comment | Missing Sync |
|---|---|---|---|
| `FORAGE_MIN_BLOOM_TEMP_C` | `engine/apiary-quality.ts:23` | "Calibrated bloom foraging temperature band (C)." | It is the **lower** bound (12 C); no Owner/Sync pointing at the 38/32 siblings. |
| `TRUCK_PAYLOAD_LB` | `engine/elevator.ts:34-35` | "Shared truck payload lb constant used across elevator calculations." | Unit is in the name; no "derived from 25 short tons × 2,000 lb" derivation or published status. |
| `ELEVATOR_OPERATING_HOURS_PER_DAY` | `engine/elevator.ts:40-41` | "Shared elevator operating hours per day constant used across elevator calculations." | Unit hours/day and its role in `ELEVATOR_UNLOADING_RATE_BU_PER_HOUR` (5,000 bu/day ÷ 10 h) are absent. |
| `LAYER_BYTES` | `engine/spatial/parallel/lod.ts:30-31` | "Shared layer bytes constant used across lod calculations." | 4 bytes per Float32 cell; feeds `estimateGridMB` and the `maxGridMB` escalation at `:5-8`. |
| `DEFAULT_MAX_GRID_MB` | `engine/spatial/parallel/lod.ts:33-34` | "Shared default max grid mb constant used across lod calculations." | Unit MB (not bytes); memory cap authority cited by `design-decisions.md:53`. |
| `PROVIDER_TURN_RETENTION` | `persistence/run-store.ts:105-106` | "Maximum provider-turn rows retained per run (oldest are dropped first)." | Owner/Sync: drop policy is implemented at `:667-705`; a change alters retained evidence. |
| `STANDARD_SPATIAL.cellM` | `engine/run-config.ts:54-58` | Enriched comment says "cellM is in metres" | Already compliant; listed here only to confirm no regression. |

## 4.3 Verified frozen-order / hash-order obligations

The section-4 ordering authorities were re-read and remain accurate:

- `CANONICAL_SYSTEM_ORDER` (`engine/tick.ts:26-43`) has 16 entries in the stated
  order; `@lat:` backlinks at `:13-14`; `assertSameSystemSet` at `:113-127`
  enforces set equality. `standardSystemNames` (`engine/systems.ts:136-154`)
  returns the non-clock, non-reporting subset in the same relative order.
- `createFinanceSystem` (`engine/finance-system.ts:86-141`) sequences the night
  subsystems; the day-365 patronage/tax-audit reordering is documented inline at
  `:108-111` and implemented at `:119-126`.
- `buildObservation` (`engine/observe.ts:1179+`) delegates to slice builders that
  sort with `compareCodeUnits`; its comment states the obligation.
- `CANONICAL_TOOL_ERROR_CODES` (`tools/tool-codes.ts:31-42`) still has 10 codes;
  `ERROR_CODES` (`core/errors.ts:18-58`) still carries one `ERROR_MESSAGES`
  entry per code (`Record<ErrorCode, string>` at `:64`).

## 4.4 Proposed fixes

Concrete before/after text for every row in 4.2 is in
[findings-and-fixes.md](findings-and-fixes.md) (F-09 / F-11 / F-12). No value,
unit or source behaviour is changed by any proposal.
