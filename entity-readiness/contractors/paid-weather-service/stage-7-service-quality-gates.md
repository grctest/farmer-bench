# Stage 7 — Service quality and gates (indices, alerts, work windows)

**Gate verdict:** Executed = fail for the advertised weather surface; Effective = fail. **Stage: not functional**.

## Question

Are the accuracy/bias draw and each multiplier applied, does a poor roll degrade a forecast, and do heat/cold indices and storm/frost alerts feed a real work-window gate rather than only a notice?

## Evidence matrix

| Claim | Status | Source symbols (file:line) | Evidence class |
|---|---|---|---|
| Accuracy/bias draw applied | Holds for scalar value | `info-network.ts#adviceObservation:297-328`; `info-advice.ts:187-204` | source-verified |
| Each multiplier applied | Holds to noise only | `info-advice.ts:162-185` | source-verified |
| Poor roll degrades forecast | **Does not hold** — there is no forecast object; a poor roll widens a scalar value's deviation from cash/quality truth | `info-advice.ts:142-204` | source-verified |
| Heat/cold indices supplied by paid service | **Absent** — no heatIndex/coldIndex symbol exists in `src/` | grep across `src/farmbench` | source-verified |
| Storm/frost alerts supplied by paid service | **Absent** from advice; frost gate uses actual forecast weather, storm/lightning uses seed flags | `weather.ts#frostHarvestGate:1203-1247`; `work-windows.ts:221-256`; `registry-work-order-harvest.ts:248` | source-verified |
| Work-window gate consumes paid advice | **Does not hold** | `work-windows.ts#workWindowGate:183-201`; `registry/scheduler.ts:1249,1317`; `registry-work-orders.ts:219` | source-verified |
| `manage_work_windows` enable uses run seed | **Does not hold** — defaults to `'farmbench'` while nightly cache uses context seed | `work-windows.ts#enableWorkWindows:83-97,#advanceWorkWindowNight:104-119`; `registry/work-windows.ts:32-37`; `labor-system.ts:601` | source-verified |

## End-to-end trace

| Step | Detail | Symbol / location | Class |
|---|---|---|---|
| Public tool / schema | `get_advice(source, topic)`; `manage_work_windows(action, fieldId)` | `info-advice.ts:48-53`; `registry/work-windows.ts:18-61` | source-verified |
| Registration / availability | `manage_work_windows` order 108, phase `M/A/E`, domain `observe`; no prerequisite | `registry/work-windows.ts:20-26` | source-verified |
| Handler | Noise draw on `advice` stream keyed by seed/day/phase/source; work windows read cached `weather.ops` flags | `info-advice.ts:155-204`; `work-windows.ts:50-77,121-176` | source-verified |
| Engine mutation | Advice: fee only. Work windows: optional `extendedSystems.workWindow` seam on enable | `info-advice.ts:205-252`; `work-windows.ts:83-97` | source-verified |
| Scheduler / Night caller | `advanceWorkWindowNight` called in labour night pass; `workWindowGate` called in scheduler and work-order builders | `labor-system.ts:601`; `registry/scheduler.ts:1249,1317`; `registry-work-orders.ts:219` | source-verified |
| Persisted state / invariants | `workWindow.today` cached; advice has no forecast state | `work-windows.ts:27-37`; grep advice state | source-verified |
| Observation / alert | Smoke/lightning alerts with `enablingTool='manage_work_windows'`; no advice-derived alert | `work-windows.ts:221-256`; `observe-views.ts:2152` | source-verified |
| Ledger / NAV settlement | Fee only; work-window gate has no price effect from advice | `info-advice.ts:208-224` | source-verified |

## Findings

- **PWS-01 (Critical)** / **PWS-03 (Critical)**: no weather forecast and no decision consumer.
- **PWS-11 (Medium)**: first cached work-window day uses default seed on `action=enable`, diverging from run-seed nightly cache.
- **PWS-07 (Medium)**: fidelity improvement not visible in error band.

Runtime: **not re-probed**. Helper-caller search establishes that indices/alerts named in the prompt are not present in the paid path.
