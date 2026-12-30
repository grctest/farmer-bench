# Stage 7 — Resistance across seasons

## Scope

`resistanceFactorAfterSpray` (`RESISTANCE_SAME_MODE_TRIP = 2`, `RESISTANCE_UNDERDOSE_INCREMENT =
0.15`, +0.05 tank-mix conflict) is live in `agronomy.ts` and `spatial-nutrients-spray-health.ts`;
`projectResistanceTrajectory` remains advisory; repeated same-mode potato sprays persist a real
penalty or the gap is honestly reported.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Constants | PASS | `application-constraints.ts:1800-1803` (trip 2, under-dose 0.15), `+0.05` tank-mix at 1834; `RESISTANCE_SPRAY_GATE = 0.9` at 1812 | source-verified |
| Live in `agronomy.ts` | PASS | `fieldMoaResistanceDetail` (`agronomy.ts:645-760`) rebuilds per-mode resistance from completed sprays, applies `resistanceFactorAfterSpray` at 691 and 742; prior-year orders replay before the current year | source-verified |
| Live in `spatial-nutrients-spray-health.ts` | PASS | `spatial-nutrients-spray-health.ts:872` applies `resistanceFactorAfterSpray` to the prior field resistance | source-verified |
| Persists across seasons | PASS | `priorYearSpraysByMode` (`agronomy.ts:535-571`) replays completed prior-year orders; `fieldMoaResistanceDetail` starts from that map then continues the current-year streak | source-verified |
| Same-mode repeat penalty actually applied | PASS | `resistanceFactorAfterSpray` adds `0.1 × (streak − trip + 1)` at trip threshold; `fieldMoaResistance` feeds `Math.min(0.5, …)` into spray efficacy in `fieldPestQuality` (`agronomy.ts:1748`) | source-verified |
| `projectResistanceTrajectory` stays advisory | PASS | Only call site is `observability.ts:3031` on `get_spray_stop_status`; output field `resistanceTrajectory` | source-verified |
| Entity-specific resistance for PVY/blackleg | **FAIL** | Resistance is per spray-mode (`fieldMoaResistance` keys on `productMode`), never per profile. With no PVY/blackleg settlement there is no entity-specific resistance state | source-verified |

## Trace

- `spray_field` → `createSprayWorkOrder` stamps `modeOfAction` (`withRecordedSprayMode`,
  `field-work-resistance.ts:54`); Night completion writes `lastProgressTick`.
- `fieldMoaResistance` (callers: tick quality at `agronomy.ts:1748/2267`, `sprayThresholdBlock`,
  observation, `invariants.ts:763`) recomputes the whole map deterministically.
- `scout_field` output publishes `resistance`, `resistanceLimit`, `resistanceVisiblePressure`;
  observation publishes `FieldSprayResistanceObservation` (`observe.ts:1260`, `nextSameModeFactor`
  from `resistanceFactorAfterSpray` at `observe-alerts.ts:4807`).

## Stage verdict

**Functional mechanism (not entity-specific)** — resistance is real, live and cross-season, but
nothing about it is keyed to `potato_pvy`/`potato_blackleg`.
