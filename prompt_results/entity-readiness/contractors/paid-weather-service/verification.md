# Verification

Source re-verification on 2026-12-28 against the current `src/` and `lat.md/`
tree. **No runtime probe was run** (no fixed-seed dispatcher run was
authorized); every material claim in this report is `source-verified` unless
explicitly marked otherwise.

## Evidence-class register

| Class | Count | Notes |
|---|---|---|
| `source-verified` | all material claims | read from `src/` and `lat.md/` at audit time |
| `runtime-probed` | 0 | no dispatcher/seed probe executed |
| `committed-artifact` | 1 (drift note only) | `tests/unit/entity-readiness/contractors-paid-weather-service.test.ts` PWS-03 is stale against the current gate (PW-23); not used as proof of behaviour |
| `historical` | 0 | prior report contents were replaced, not relied on |

## Prompt anchor verification

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` | yes | yes | yes | 15 |
| `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` | yes | yes | yes | 4 |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | 13 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 50 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 9 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 517 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 27 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 32 |
| `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | yes | yes | yes | 2 |
| `src/farmbench/engine/weather.ts#dailyWeather` | yes | yes | yes | 99 |
| `src/farmbench/engine/water-operations.ts#frostHarvestGateForField` | yes | yes | yes | 3 |

All prompt anchors resolve; none is a zero-caller symbol.

## Source files cited

- `src/farmbench/engine/info-network.ts` — present
- `src/farmbench/engine/info-state.ts` — present
- `src/farmbench/engine/info-sensors.ts` — present
- `src/farmbench/engine/info-subscriptions.ts` — present
- `src/farmbench/engine/market-advice.ts` — present
- `src/farmbench/engine/finance-system.ts` — present
- `src/farmbench/engine/work-windows.ts` — present
- `src/farmbench/engine/weather.ts` — present
- `src/farmbench/engine/water-operations.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/state/invariants-extra.ts` — present
- `src/farmbench/engine/reputation.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/registry/info-advice.ts` — present
- `src/farmbench/tools/registry/info-economy.ts` — present
- `src/farmbench/tools/registry/info-common.ts` — present
- `src/farmbench/tools/registry/observe.ts` — present
- `src/farmbench/tools/registry/machinery/hire-contractor.ts` — present
- `src/farmbench/tools/registry-work-orders.ts` — present
- `src/farmbench/tools/registry-work-order-harvest.ts` — present
- `src/farmbench/tools/harvest-gates.ts` — present
- `src/farmbench/engine/consultation.ts` — present
- `src/farmbench/engine/coop-system.ts` — present
- `src/farmbench/engine/machinery.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/information-programs.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/precision-agronomy.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/invariants.md` | yes |
| `lat.md/tools.md` | yes |
| `README.md` | yes |
| `CHANGELOG.md` | yes |

## Summary

- Anchors checked: 11; missing: 0; zero-caller: 0; unexported: 0.
- lat.md references unresolved: 0.
- Runtime probe: not performed; no seed/ruleset/opening-scenario/horizon claims
  are made.
- No files under `src/`, `tests/`, catalogs, configuration or `lat.md/` were
  modified. `prior/` and `probes/` were left untouched (none present in this
  folder).

