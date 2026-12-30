# 01 — Orientation

Can a correct agent see due births, calving dates, dystocia risk, newborns, the
colostrum reserve/window and mineral deficiencies **before** the window closes?

Evidence class: **source-verified** (no dispatcher probe). Helper check: direct
`colostrumStatus` call confirmed window open at ageDays 0/1/2.

## Gate matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | `get_herd_status` (order 131), `get_observation`; both registered once | `src/farmbench/tools/registry/foundation.ts:148`, `observe.ts:5509` — source-verified |
| Reachable | `phase:'*'`; `get_herd_status` always in `availableToolsForState`; `get_observation` read-only | `foundation.ts:1435` (`phase:'*'` for PLACEHOLDER_TOOLS) — source-verified |
| Executed | direct handler `herdStatus()` / `buildObservation()`; read-only, no state change | source-verified |
| Effective | fields derived from persisted `herd.colostrum`, `herd.minerals`, `herd.breeding`; no caller labels | source-verified |
| Observable/recoverable | alerts name `give_colostrum`, `assess_copper_risk`, `manage_livestock`; `COLOSTRUM_WINDOW_OPEN`, `CALVING_RISK`, `WITHDRAWAL_ACTIVE`, `MINERAL…` | `foundation.ts` alerts block; `observe-alerts.ts:3578/3598/3609` — source-verified |
| Settled/durable | reads only; survives tick/phase since state is persisted | source-verified |
| Repeatable | recomputed every call; no cached verdict | source-verified |

## Trace

- **Public tool:** `get_herd_status` (`domain:'livestock'`, `action:'get_status'`,
  `phase:'*'`), handler `herdStatus(state, herdId, detail, cursor, limit, context)`
  in `src/farmbench/tools/registry/foundation.ts`.
  - `colostrum: colostrumStatus(herd, state.clock)` (`foundation.ts:448`) →
    `{windowOpen, reserveL, calvesFed, calvesMissed, newborns, ageDays}`.
  - `minerals: mineralStatus(herd, state.clock)` (`foundation.ts:485`) →
    `{inventoryKg, daysSinceSupplemented, deficiencyFlags, deficient, dailyNeedKg}`.
  - `dystociaRisk: damSideDystociaRisk(herd)` (`foundation.ts:447`,
    `care.ts:792`) → `{sireWeightKnown, severity, score, reasons}`.
  - `withdrawal` from `checkLivestockSaleAllowed(herd.id, herd.treatments, ticks)`.
  - Alerts: `COLOSTRUM_WINDOW_OPEN` (enablingTool `give_colostrum`),
    `CALVING_RISK` (`manage_livestock`, `requires:'assist_birth'`),
    `WITHDRAWAL_ACTIVE`.
- **Calving dates:** the `calvingDue` block in `get_observation` is read from the
  `scheduled` `parturition` forecast item (`observe-views.ts` ~6325), created by
  `breedLivestock` (`registry-livestock-husbandry.ts:576`, `forecastOnly:true`,
  `dueDay`, `dueYearIndex`). `herd.breeding.daysBred` is also published.
- **`get_observation`** → `buildObservation` (`observe.ts:5509`) →
  `projectHerdBlocks` (`observe-views.ts`):
  - `newbornHead` from `herd.colostrum.newborns` (all species) (`observe-views.ts:6415`).
  - `mineral` block (`deficiencyFlags`, `copperBand`, `copper.*`, `withdrawal`)
    from `assessCopperRisk`/`mineralStatus` (`observe-alerts.ts:~5333`).
  - `colostrum` and `dystociaRisk` detail blocks are **only emitted for species
    matching `/beef|dairy|cow|cattle/`** (`observe-views.ts:~6500–6540`) — see CN-J.
  - Global alerts are species-agnostic (`observe-alerts.ts:3578` etc.).
- **Night writer:** `createStandardSystems` → livestock tick
  (`advanceHerdForTick`, `livestock-tick.ts:731`) advances gestation, births,
  colostrum window age, mineral tick and dystocia; invariant gate at night close.

## Outcome

Orientation is **functional** for `get_herd_status` on every species and through
global alerts. `get_observation` is asymmetric: its detailed `colostrum` /
`dystociaRisk` blocks silently omit sheep and swine (CN-J, Low), and its
`windowHoursLeft` reports `0` while `windowOpen` is still true at age day 2
(CN-I, Medium).

Open/pending findings: CN-I, CN-J.
