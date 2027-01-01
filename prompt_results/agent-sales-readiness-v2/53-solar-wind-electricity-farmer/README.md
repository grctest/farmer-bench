# The solar-wind-electricity farmer — audit report

Audit of FarmBench agentic readiness for the narrow lens: **contracted-floor
energy revenue linked to seasonal solar/wind resource, with capital and
decommission liability**, run through the public tool surface for a fixed-seed
(`--seed 1`) 365-day season.

Re-derived from current source + runtime probes on 2026-12-29.

## Implementation status (2026-12-31)

**Resolved — all five findings are implemented and verified against the
current tree.** The energy loop remains live, weather-linked and reachable, and
every reporting/calibration gap flagged below is now enforced on the public
surface:

- F-53-1: `settle_energy_contracts` now publishes `exportCreditCents` and
  `totalEnergyRevenueCents`.
- F-53-2: `get_observation.diversified` now publishes `contractTerms` and
  per-site `energySiteStatus`.
- F-53-3: `convert_field_to_energy` reports post-posting `cashCents`.
- F-53-4: `revenueCents`/`priceCents` are rejected (`VALIDATION_ERROR`), never
  silently dropped.
- F-53-5: decommission discharge trigger is published as `retire_enterprise`.

Per-finding evidence and commands are in
[findings-and-fixes.md](findings-and-fixes.md) (Implementation status) and
[verification.md](verification.md) (Implementation verification). The original
audit evidence below is preserved unchanged.

## Verdict

**Pass with findings — the energy loop is live, reachable and weather-linked;
the suspected "flat annual contract behind a weather reading" seam does not
exist in the current tree.**

- Stage loop: 8/8 stages reachable through the dispatcher; conversion, annual
  settlement, automatic year-end Night settlement, export metering and the
  decommission cash discharge all mutate real ledger/cash/NAV state.
- Weather linkage: `settleEnergyContracts` prices metered kWh from the same
  daily `weatherForRunDay`/`dailyWeather` radiation and wind series the
  observation publishes. Seed 1 vs seed 2 produce different settled revenue
  (69,984c vs 59,888c on an identical 1-acre solar site).
- No blocker. The findings are reporting/calibration issues, not dead seams.

## Evidence classes used

- `source-verified` — file/symbol plus a traced live caller chain in `src/`.
- `runtime-probed` — a fixed-seed `--seed 1` dispatcher probe in `probes/`.
- `docs-cited` — the `lat.md` design text this behaviour is measured against.

## Stage results

| Stage | Document | Status | Evidence |
|---|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Pass with gap | `runtime-probed` |
| 2 Weather signal | [stage-2-weather-signal.md](stage-2-weather-signal.md) | Pass | `runtime-probed` + `source-verified` |
| 3 Conversion | [stage-3-conversion.md](stage-3-conversion.md) | Pass with minor | `runtime-probed` |
| 4 Economics | [stage-4-economics.md](stage-4-economics.md) | Pass with finding | `runtime-probed` + `source-verified` |
| 5 Settlement | [stage-5-settlement.md](stage-5-settlement.md) | Pass | `runtime-probed` + `source-verified` |
| 6 Tools | [stage-6-tools.md](stage-6-tools.md) | Pass | `runtime-probed` + `source-verified` |
| 7 Liability | [stage-7-liability.md](stage-7-liability.md) | Pass with note | `runtime-probed` + `source-verified` |
| 8 Settlement & evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | Pass | `runtime-probed` |

## Findings

Severity-ranked findings and file/symbol-level fixes are in
[findings-and-fixes.md](findings-and-fixes.md). Summary:

| ID | Severity | Finding |
|---|---|---|
| F-53-1 | Medium | Settled `revenueCents` omits the export leg (quote covers both), misleading reconciliation |
| F-53-2 | Medium | `buildObservation` omits contract terms (floor/export share, due day, decommission) |
| F-53-3 | Low | Conversion success payload echoes pre-posting `cashCents` |
| F-53-4 | Low | `revenueCents` accepted then silently ignored on `settle_energy_contracts` |
| F-53-5 | Low | No scheduled end-of-life; decommission only discharges on manual divestiture |

All five findings are resolved as of 2026-12-31 (see Implementation status).

## Probe

- `probes/probe-energy-loop.seed1.ts` — fixed-seed dispatcher probe.
- `probes/probe-energy-loop.seed1.out` — captured output.
- `probes/probe-energy-loop.current.ts` / `.out` — post-fix probe (2026-12-31)
  confirming F-53-1..F-53-5 on the current tree.

## Documents

- [verification.md](verification.md) — symbol/anchor verification and evidence map.
- [findings-and-fixes.md](findings-and-fixes.md) — findings, severity, exact fixes.
- Stage documents above, one per stage in prompt section 3.

