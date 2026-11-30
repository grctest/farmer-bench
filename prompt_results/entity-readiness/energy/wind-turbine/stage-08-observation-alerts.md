# Stage 8 — Observation and alerts — Wind turbine

Gate classification: **Partially functional** (WI-02).

## Claim under audit

Verify status/observation disclose condition, capacity, floor, share, due day, enabling tools.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_enterprise_status`, `get_power_status`, `get_observation` |
| Registration + availability predicate | read-only, provider-visible |
| Handler | `energyWeather`/`energySiteStatus` (`diversification.ts:527-563`); `energyExport` slice (`observe-views.ts:787-798`) |
| Engine mutation | none |
| Scheduler / Night caller | per-tick observation assembly |
| Persisted state + invariants | read-only |
| Observation / alert | condition/capacity (:544-557), floor/share (:558-559), due day (:560), enabling tools (:538,562), `exportQuote` (`operations.ts:1040`) |
| Ledger / NAV settlement | n/a |
| Exact source symbols | `diversification.ts:527-563`; `operations.ts:1001-1054`; `observe-views.ts:787-798,1620` |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | condition + capacity | :544-557 | source-verified | PASS |
| 2 | floor + share + due day | :558-560 | source-verified | PASS |
| 3 | enabling tools | :538,562; `operations.ts:1044` | source-verified | PASS |
| 4 | `solarMjToday` / windMs | :532-533; `observe-views.ts:1620` | source-verified | PASS |
| 5 | applied settlement multiplier visible | absent from :540-563 | source-verified | GAP — WI-02 |

## Gate assessment

Observable gate partial on the applied wind multiplier only; all other disclosures pass.

## Findings pinned to this stage

WI-02 (open, Medium). Prior observation-mislabel (F-PE-01/F-BG-01) is resolved on current source.

## Stage verdict

Wind status discloses core state but hides the applied settlement multiplier. Evidence class: **source-verified**; no dispatcher probe.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. WI-02 remains Medium; applied multiplier absent from status. Post-remediation context: WI-01 — `retire_energy` releases the payable once, clears `energyUse` and removes site records. Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/calibrated-weather.ts#WET_REGIME_PROBABILITY_MULTIPLIER`, `src/farmbench/engine/weather.ts#dailyWeather`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
