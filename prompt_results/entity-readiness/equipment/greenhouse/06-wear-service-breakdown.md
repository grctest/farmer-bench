# Stage 6: Wear, service and breakdown

**Stage verdict: Partially functional** — evidence class **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `manage_greenhouse action=service` and `action=climate` fault gate |
| Reachable | PASS | fault is live within 7 absolute days; service requires funds and a real fault |
| Executed | PASS | `serviceGreenhouseClimate` clears fault and posts one ledger pair |
| Effective | PARTIAL | fault drives climate off-target, but mode energy is still billed at the full rate |
| Observable and recoverable | PASS | high-severity fault alert with `action=service`, `NO_FAULT`/`ALREADY_SERVICED`/`INSUFFICIENT_FUNDS`, residual-debit notice |
| Settled and durable | PASS | `fault.untilDay` and `lastServiceOrdinal` are absolute ordinals; one posting per service |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run executed |

## Complete trace

- **Failure.** `advanceGreenhouseNight` rolls `uniform(seed,'machinery.breakdown',day,'greenhouse-fault:<fieldId>',0)`; with chance `GREENHOUSE_FAULT_CHANCE_PER_NIGHT = 0.004` it sets `fault = {kind: heater|vent|sensor, untilDay: ordinal + GREENHOUSE_FAULT_DURATION_DAYS (7)}`. Faults self-clear after 7 days and post a `GREENHOUSE_FAULT_RESIDUAL_DEBIT_CENTS = 1_500` repairs/cash entry plus a `GREENHOUSE_FAULT_CLEARED_UNREPAIRED` notice.
- **Control removed.** `setGreenhouseClimate` refuses the affected mode (or all modes for `sensor`) with `CONTROLLER_FAULT` while active.
- **Climate off-target.** While faulted, `inside = outside + 3` and humidity gains +6; a working heater/vent setpoint no longer holds. Disease pressure rises once humidity crosses 78%.
- **Service.** `serviceGreenhouseClimate` (`greenhouse-climate.ts`) refuses `NO_FAULT`, `ALREADY_SERVICED` (same absolute ordinal) and `INSUFFICIENT_FUNDS`; on success posts `GREENHOUSE_SERVICE_COST_CENTS = 2_500` to `repairs`/`cash`, clears `fault`, stamps `lastServiceOrdinal`. One claim per tick cannot erase a fault twice.
- **Observation.** `greenhouseAlerts` raises a high-severity fault alert with `enablingTool: 'manage_greenhouse action=service'`; `manage_greenhouse status` returns the `fault` object. The field `greenhouse` observation block does not include `fault` (`GH-OBS-FAULT`).
- **Separate from structure repair.** A climate controller fault is repaired by `action=service`; physical damage to the protected structure is repaired by `repair_structure` (stage 7). The two never mint condition twice.

## Entity-specific checks

- A faulted controller cannot report ideal conditions: status publishes the fault and the off-target humidity; the disease factor shown is still the bare helper (`GH2-DISEASE-TERM`). **PARTIAL.**
- Broken controller still charging full heat energy. **FAIL** — see `GH-FAULT-ENERGY`.

## Findings

- **GH-FAULT-ENERGY (Medium):** `chargeGreenhouseEnergyOrNotice` is called with `CLIMATE_ENERGY_CENTS[climate.mode]` regardless of `fault`; a faulted heater keeps billing 2,400c×factor/night for seven nights while delivering `outside + 3`. Fix at `greenhouse-climate.ts#advanceGreenhouseNight`: derive an *effective* mode (`closed` when `sensor`, `closed`/derated when `heater`/`vent` fault matches `climate.mode`) for the energy charge, and name the wasted charge in the fault notice.
- **GH-OBS-FAULT (Low):** add `fault` to the field `greenhouse` view and a `code` to the fault alert.

Back to the [pack index](README.md).
