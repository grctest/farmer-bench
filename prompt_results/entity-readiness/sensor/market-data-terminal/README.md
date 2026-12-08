# Entity readiness: `market_terminal` installed sensor

Audit of the single `market_terminal` row in `SENSOR_CATALOG` as a purchased, farm-wide
terminal whose published accuracy reduces price-advice noise on covered reads rather than
being a stored accuracy field nobody consults.

- Prompt: `prompts/plan-prompt/sensor-05-market-data-terminal.md`
- Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm",
  horizon 365 days. Runtime behaviour **not re-probed**.
- Overall verdict: **Partially functional**
- Technical-support result: acquisition, farm-wide install, price-advice noise reduction,
  observation and NAV settlement are wired; the same durability defects as other sensors
  (no expiry on `state.sensors`, no pruning of `infoNetwork.sensors`) remain, and the
  catalog authority is split.
- Economic result: **Not verified**. Cost is 12000 cents and the benefit is a 0.7 noise factor on
  price reads; no fixed-seed run was performed.

## Enhancement pass

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged).

Counts: confirmed 8 · corrected 0 · invalidated 0 · new 0 (MT-01..MT-08 re-derived from current
source). MT-02's NAV citation moved to `scoring.ts:234-240`. MT-01/MT-02/MT-04/MT-06 duplicate
WST-13/WST-14/WST-15 and RG-11/RG-12/RG-14 - fix once in the shared sensor owner.

## Documents

| File | Stage |
| --- | --- |
| [stage-01-catalog-identity-acquisition.md](./stage-01-catalog-identity-acquisition.md) | Catalog identity and acquisition |
| [stage-02-farm-wide-install.md](./stage-02-farm-wide-install.md) | Farm-wide install |
| [stage-03-noise-reduction-authority.md](./stage-03-noise-reduction-authority.md) | Noise reduction authority |
| [stage-04-decision-reach.md](./stage-04-decision-reach.md) | Decision reach |
| [stage-05-settlement-recurrence.md](./stage-05-settlement-recurrence.md) | Settlement, recurrence and durability |
| [findings-and-fixes.md](./findings-and-fixes.md) | Ranked findings with fixes and regression scenarios |
| [verification.md](./verification.md) | What was verified, how, and what could not be |

## Key source symbols

- `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG` (market_terminal at info-sensors.ts:83-94)
- `src/farmbench/engine/info-sensors.ts#marketSensorMultiplier` (info-sensors.ts:242-247)
- `src/farmbench/engine/info-sensors.ts#sensorResidualCents` (info-sensors.ts:254-266)
- `src/farmbench/tools/registry/info-advice.ts` (`get_advice` :238; sensor multiplier :543-548; reported :772)
- `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` (`buy_sensor` :273, `get_sensors` :412)
- `src/farmbench/engine/scoring.ts#sensorCapitalCents` (scoring.ts:231-239)
