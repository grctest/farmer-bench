# Findings and fixes - grain dry-down and moisture farmer

All source-verified against current `src/farmbench`. Fixed setup: seed 42,
ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365 days. Runtime not
re-probed. Counts: Critical 0, High 0, Medium 1, Low 3.

## Medium

### D31-R1 - Over-capacity `dry_batch` commits a partial dry and charge under a rejection code

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/storage.ts:1460-1685` (partial
  branch), `src/farmbench/runner/dispatcher.ts:1526-1600` (state committed for
  any code), `src/farmbench/tools/registry-types.ts:435-459` (`CAPACITY_EXCEEDED`
  is a rejection).
- **Why:** the handler dries `plan.acceptedBu`, merges the overflow, posts the
  fee and fuel to the ledger, then returns `CAPACITY_EXCEEDED`. The envelope is
  `ok: false`, so the agent's mental model is "nothing happened", while cash was
  spent and the lot changed. A retry with identical args is served from the
  idempotency cache and cannot finish the remainder; the agent must invent
  different args to continue.
- **Fix:** return a partial-success status (e.g. `PARTIAL_FILL`, already mapped
  to `partial` by `toolStatusForCode`) with the overflow remainder and an
  explicit `nextArgs` for the follow-up batch, or refuse before mutation when
  capacity is short. Keep the once-keyed ledger.
- **Positive regression:** a 10,000 bu lot with a 2,000 bu window dries 2,000
  bu, reports `PARTIAL_FILL` with `overflowBu: 8000`, and a follow-up call with
  the returned args dries the rest; total fee equals the sum of the batches.
- **Negative regression:** a lot within capacity returns `OK` and posts one
  batch fee.

## Low

### D31-R2 - `resolveAerationHumidity` has no production caller

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/harvest-moisture.ts:323-360`; live path
  `src/farmbench/engine/storage-logistics.ts:286-322`.
- **Why:** the helper documents "caller humidity wins", which contradicts the
  engine-owned aeration air source; dead code that invites a future
  caller-trusted RH. (Prior V31-01, still open.)
- **Fix:** delete it, or re-implement `storageAirForDay` on top of it with the
  caller branch removed.
- **Positive regression:** a grep shows one humidity resolver, and a caller
  `relativeHumidityPct` is echoed as ignored.
- **Negative regression:** seed-derived weather still yields the same RH.

### D31-R3 - `get_storage_status` resolves weather differently from the aeration tool

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/observability.ts:261-263`
  (`dailyWeather(seed, day)`), `src/farmbench/engine/weather.ts:374-395` (no
  climate, no year), vs `storage.ts:401-426` (`weatherForRunDay` with climate
  and year).
- **Why:** the equilibrium the agent plans with can differ from the air the fan
  will actually use in a non-normal climate or after year 1.
- **Fix:** use `weatherForRunDay({seed: context?.seed, climate: state.climate,
  yearIndex: state.clock.yearIndex, day: state.clock.day})` in
  `get_storage_status`, as `get_field_status` already does.
- **Positive regression:** for a drought-regime year-2 run, the readout's
  equilibrium equals the value `aerateGrainLot` receives.
- **Negative regression:** year 1 normal climate is unchanged.

### D31-R4 - Aeration can re-wet a lot above safe storage without stamping a wet clock

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/drying.ts:2190-2245`
  (`aeratedMoisturePct` can rise; only `clearWetClockIfDry` is applied),
  `src/farmbench/engine/market-system.ts:661-680` (heating path gated on
  `wetHoldingLimitHours !== undefined`).
- **Why:** a dry lot aerated with humid air can exceed the safe ceiling, but no `wetHoldingLimitHours`
  is set, so Night heating/spoilage is not priced and only the moisture numbers
  reveal the problem.
- **Fix:** when aerated moisture ends above the profile safe maximum, stamp the
  wet clock from the handling profile (the same helper harvest uses,
  `drying.ts:1715`) and emit a warning in the result.
- **Positive regression:** aerating a 13% lot with 90% RH air that raises it to
  16% sets `wetHoldingLimitHours` and the Night path prices the risk.
- **Negative regression:** aerating down to 12.5% clears the clock and posts no
  heating loss.

## Not findings (checked and refuted)

- V31-04 - the dryer `targetMoisturePct`/`availableHours` are in the generated schema
  (`input-schema-fallbacks.json`) and read by the handler
  (`storage.ts:1204-1223`).
- Caller dryer economics - `rateCentsPerBu`, `fuelLitresPerBu`,
  `capacityBuPerHour`, `dryingTempC`, `exposureHours` are echoed as ignored
  (`storage.ts:1206-1217`).
- Aeration exchange rate - caller value is ignored and clamped
  (`storage.ts:1700-1730`, `drying.ts:2179-2184`).
- Double drying at the elevator - `dryingFeePaidCents` is credited
  (`logistics.ts:1643-1665`).
