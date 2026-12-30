# Stage 12 — Profit, invariants and repeatability

**Prompt scope.** Reconcile a fixed-seed 365-day scheduling season through right purchase, per-event
volume × tariff, stage-weighted yield gain (flowering 1.5 vs planted 0.7) and the
`WATER_RIGHT_EXCEEDED`/`WELL_CAPACITY_EXCEEDED` guard paths; repeat a second season to prove right
expiry and drought state persist; report technical support and economics separately.

## Status of the runtime reconciliation

**Not runtime-probed.** No fixed-seed dispatcher run was executed for this audit (the prompt allows a
minimal probe only with explicit operator authorisation, which was not present). The reconciliation
below is **source-derived arithmetic**, which can show feasibility and impossible states but cannot
prove a dispatcher path succeeds.

## Source-derived season reconciliation (fixed parameters)

Seed `agentic-iw-01`, ruleset `realism_v1`, default starting state, 40-acre well field, 365 days:

| Line | Value | Basis |
|---|---|---|
| Right purchase (1 yr) | 117,500¢ | `25·2500 + 150·100 + 40·1000` |
| Full annual volume 25 ML | 25,000,000 L | `irrigationVolumeLitres` |
| Energy, full 25 ML | 831¢ | `25 × 1.8 / 0.65 × 12` |
| Energy ÷ purchase | **0.7%** | IEW-02 |
| 10 mm pass at flowering | 54¢, soil +15 mm | `appliedMm × stageWeight` (IEW-06) |
| 10 mm pass at planted | 54¢, soil +7 mm | same |
| `WATER_RIGHT_EXCEEDED` | fires when cumulative metered mm > `remainingRightMm` | `checkIrrigationFeasibility` |
| `WELL_CAPACITY_EXCEEDED` | fires when a pass exceeds the drought-cut daily depth | `checkIrrigationFeasibility` |
| Right expiry | `expiresYearIndex = year + 1` → `ensureFieldWater` returns `undefined` in year+1 → refused | `acquireWaterRight`, `ensureFieldWater` |
| Drought persistence | `droughtSeverityForState` reads the active event; `droughtAvailabilityForSource` is a pure function of it | `water-rights.ts` |

Second-season repeatability: the right expires after `year + max(1, years)`, so the agent must re-buy;
the drought curve is recomputed from the active event each day. This can be reasoned from source but
was not exercised.

## Invariants and durability

- `assertStateInvariants` validates water rights (unique ids, source enum, `usedMl ≤ annualLimitMl`,
  valid expiry/priority years, positive well capacity), events (unique ids, finite non-negative
  `volumeMl`/`energyKwh`, integer `costCents ≥ 0`) and last-irrigation dates at every state boundary.
- Settlement writes survive a tick because they are persisted on `state.water` / `state.fields`, and
  the event list is bounded (`MAX_IRRIGATION_EVENTS = 400`).
- Year boundary: `normalizeWater` resets `usedMl` when `lastIrrigationYearIndex !== yearIndex`; the
  right's expiry is honoured in `ensureFieldWater`, `applyIrrigateCompletion`, the field observation
  and NAV.
- The year-boundary NAV check skips expired rights (`waterRightCapitalCents`).

## Result

**Technical support: PASS with caveats** (all helpers and invariants are present and wired; one dead
export — IEW-07; two caveats on gate semantics — IEW-01/IEW-15; observation issues IEW-04/IEW-05).
**Economics: not viable as a priced operational loop on its own** — energy is ~0.3–0.7% of the right
purchase (IEW-02), and the peak-stage weight adds unmetered soil water (IEW-06); profitability was not
simulated. **Repeatability: not verified at runtime.** No runtime probe executed.
