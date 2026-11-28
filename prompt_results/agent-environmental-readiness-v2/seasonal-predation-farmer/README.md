# Seasonal-predation farmer — audit index (re-run)

## Scope and evidence basis

Re-run of prompt 30 against current source at commit `b22a8a34`. Narrow lens: predator activity peaks on seeded seasonal bands and introductions drive disease, so nightly losses vary with the calendar. Breeding/genetics, ration and marketing are out of scope.

**Evidence labels**

- `source-verified` — checked by direct read of current `src/farmbench/...` symbol and line.
- `committed-artifact` — checked against `lat.md` remediation docs or `docs/reference/scripted-year-baseline.json`.
- `runtime-probed` — fixed-seed dispatcher/lifecycle probe executed. **None re-executed in this re-run**; no live model provider invoked.

## Verdict

Predation and disease mortality are **live and consequential**: seeded seasonal bands drive a real `predationRisk`, event flags are wired into the herd system, nightly kills settle with movements, and the agent now sees a **forward** risk band from `predationRiskView`. Residual gaps are concentrated in read-tool divergence, hygiene not affecting kills, and missing event/loss attribution in observation.

**Current open finding count: 4** (2 MEDIUM, 2 LOW). See `findings-and-fixes.md`.

## Stage map

| Stage | Document | Bottom line |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | `buildObservation` now uses forward `nightlyRiskPct` + `daysToPeak`. Works. |
| 2. Seasonal risk | [stage-2-seasonal-risk.md](stage-2-seasonal-risk.md) | Seeded `PREDATOR_PROFILES` bands live. Works. |
| 3. Introductions | [stage-3-introductions.md](stage-3-introductions.md) | Flags wired; not surfaced in observation. |
| 4. Housing and hygiene | [stage-4-housing-and-hygiene.md](stage-4-housing-and-hygiene.md) | Hygiene feeds disease only, not kills; tools mutate real state. |
| 5. Nightly losses | [stage-5-nightly-losses.md](stage-5-nightly-losses.md) | Kills/injuries settle with movements; no cash readout. |
| 6. Observation | [stage-6-observation.md](stage-6-observation.md) | Two projections still disagree; event flags absent. |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Committed paired lens exists. |

## Previously reported, now fixed

- **Observation risk band was historical, not seasonal (was HIGH).** `observe-views.ts:2104,2249-2256` now derives the band from `predationRiskView(...).nightlyRiskPct` and publishes `daysToPeak` + `historicalEvents`. `source-verified`.

Ranked findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
