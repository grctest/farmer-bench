# Stale observation farmer - agent-readiness audit

**Lens:** the agent can distinguish fresh from stale readings before acting.
**Persona:** an AI agent playing a fixed-seed 365-day season through the public tool
surface, buying imagery, reading the observation, and checking that a reading is
flagged stale only after its valid date, that the flag names the refresh/apply
tool, and that sensor noise reaches an installed sensor's confidence.

**Verdict: NOT READY for the lens.** The dating algebra, the alert timing and
the sensor-noise chain are live and correct at the helper level, but the
provider-facing tool surface cannot express either the imagery purchase or the
prescription, the order ledger is a lifetime cap with no pruning, and several
enabling-tool/observability seams are dropped before the agent sees them.

**Method:** static audit of `/workspace/farmer-bench` at this checkout. No test
suite, benchmark or season simulation was run (operator constraint). Evidence is
(a) source read through the live-caller chain, (b) committed tests/artifacts read
as text, and (c) one pure, read-only schema-export probe
(`exportToolSchemas()` in `bun -e`, no farm state) to read the assembled
provider schema. Where the prompt asks for a `--seed 1` dispatcher probe, this
audit cites the file/symbol live-caller chain instead, as the prompt allows.

## Stage documents

| # | Stage | Document | Verdict | Headline |
|---|---|---|---|---|
| 1 | Tool exposure | [01-tool-exposure.md](01-tool-exposure.md) | BROKEN | Registered and routed, but `order_imagery` has no `product_id` and `apply_imagery_prescription` has no `order_id` in the provider schema; no product catalog is published. |
| 2 | Date arithmetic | [02-date-arithmetic.md](02-date-arithmetic.md) | WORKS | One inclusive 365-day algebra; `offsetInfoDays` clamps at zero and is live in `get_advice`. |
| 3 | Reading validity | [03-reading-validity.md](03-reading-validity.md) | WORKS | `validUntilDay` + `validUntilYearIndex` derived from order date + revisit band and cross-year checked by the invariant. |
| 4 | Stale alert timing | [04-stale-alert-timing.md](04-stale-alert-timing.md) | WORKS | Fires at `days <= 2` (before, on and after expiry); day-0 wording is ambiguous. |
| 5 | Enabling tool | [05-enabling-tool.md](05-enabling-tool.md) | BROKEN | The alert names `order_imagery`, but the tool wrapper discards the engine's `enablingTool`/`reason` on stale and no-zone refusals. |
| 6 | Sensor noise | [06-sensor-noise.md](06-sensor-noise.md) | WORKS | `sensorNoiseMultiplier` reaches `orderImagery` through `weatherSensorMultiplier` and moves confidence; readout gaps only. |
| 7 | Action | [07-action.md](07-action.md) | WORKS-WITH-GAPS | The prescription really settles VRI into irrigation, but it is unreachable by id from the provider schema, has no applied marker, and can be charged repeatedly. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | WORKS-WITH-GAPS | Freshness is not cosmetic - it changes irrigation settlement and eco-credit uncertainty - but no shipped 365-day driver exercises imagery. |

See [findings-and-fixes.md](findings-and-fixes.md) for the ranked findings and
exact file/symbol fixes.

## Findings by severity

- **Critical:** 0
- **High:** 3 (F1, F2, F3)
- **Medium:** 6 (F4, F5, F6, F7, F8, F9)
- **Low:** 7 (F10, F11, F12, F13, F14, F15, F16)

## What was suspected vs. what the code shows

| Suspected seam (prompt section 4) | Verdict |
|---|---|
| Imagery alerts fire only after expiry | **Does not reproduce.** `imageryAlerts` keeps `days <= 2`, so it warns two days before expiry as well (`src/farmbench/engine/imagery.ts#imageryAlerts`, imagery.ts:364-381). |
| Imagery alerts name no enabling tool | **Partly true through the public path.** The alert object carries `enablingTool: 'order_imagery'` (imagery.ts:378), but the prescription refusal's `enablingTool`/`reason` is discarded by the tool wrapper (`src/farmbench/tools/registry/imagery.ts`, registry/imagery.ts:66-68). |
| Noise model published without a live sensor caller | **Does not reproduce.** `orderImagery` calls `weatherSensorMultiplier` -> `sensorNoiseMultiplier` and the sensor multiplier changes both the drawn values and `confidence` (imagery.ts:171-194; info-sensors.ts:203-257). |
| `infoNotExpired` boundary off by one | **Does not reproduce.** It is inclusive (`current <= expiry`, info-state.ts:337-345), documented as such, and pinned by `tests/unit/entity-readiness/contractors-lawyer.test.ts:397-418`. |

## Evidence labels

- **source-verified** - read in this checkout (file/symbol cited).
- **schema-probe** - pure read-only evaluation of `exportToolSchemas()`; no farm state, no simulation.
- **committed-artifact** - a committed test or JSON artifact read as text (not executed).
- **runtime-probed** - none; no season or test run was executed in this audit.
