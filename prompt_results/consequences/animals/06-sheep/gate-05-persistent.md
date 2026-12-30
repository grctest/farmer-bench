# Gate 5 — Persistent

**Verdict: Partially functional.**

## Trace tuple

| Element | Evidence (source-verified) |
|---|---|
| Public tool / schema | Any live mutator followed by `end_day` / year rollover; observation reads. |
| Registration / availability | Live. |
| Handler | `advancePhase`/`advanceHerdForTick`; `advancePaddocksNight`; `advanceSpeciesChoresNight`; `advanceHerdDisease`. |
| Engine mutation | Persisted fields are not cleared by the day/year boundary. The only year-scoped clear found on the livestock tick is `resetColostrumForYear` (`colostrum`). |
| Scheduler / Night caller | `advancePhase` rolls `yearIndex + 1, day 1`; no sheep state reset runs at rollover. |
| Persisted state | Survive day 365 / year rollover: `healthPct`, `conditionScore`, `care.*`, `minerals`, `copperDoseStamps`, `copperAttributionCapped`, `treatments` (absolute ticks), `quarantineUntilDay` (absolute ordinal), `disease`, `parasiteProgramme`, `woolLastShearYearIndex`, `predation`, `incident`, `mortalityDebt`, `speciesDetail`, paddock `parasiteLoad`/`restDays`/`residualCm`, inventory `WOOL-*` lots, buyer standing. |
| Observation / alert | `get_herd_status` re-reads persisted state; `wool.daysSinceShear` keeps growing across years; withdrawal countdown recomputes from absolute ticks. |
| Recovery action | Paid recovery remains reachable after rollover (same handlers). |
| Buyer / disposal gate | `livestockSaleGate` reads persisted `treatments`/`quarantineUntilDay`/`disease` after rollover. |
| Ledger / NAV | `mortalityDebt` and outstanding payables carry; NAV and ledger settle through `computeNav`. |
| Exact symbols | `state/herd-state.ts#HerdState`; `livestock-tick.ts#advanceHerdForTick`; `livestock-movements.ts#migrateHerdHealthStamps`. |
| Evidence class | **source-verified**. |

## Year-boundary assertions (source-derived)

- `advancePhase` increments `yearIndex` and resets `day = 1`; no livestock pass
  clears the flock-state fields listed above.
- `woolLastShearYearIndex` persists, so a year-0-sheared flock has
  `woolLastShearYearIndex = 0`, and in year 1 `shearWool` is **not** blocked by
  `ALREADY_SHEARED` (it only blocks same-year), but the fleece age is > 365 d →
  `fleeceConditionGrade` yields **C** (`daysSinceShear > 365`) — a degraded
  carry-over clip is implied by shear age, not by a stored lot.
- An unshorn year creates **no** inventory lot (so there is no persisted
  "degraded old clip" object); the next shear simply grades low. This is the
  documented behaviour, not a reset (see N4).
- `copperDoseStamps` are persisted (capped 16) and survive; the 28-day
  withdrawal is absolute ticks and simply elapses (correct), while the stamps
  remain for attribution.
- Restocking the **same herd id** migrates disease/quarantine/withdrawal but
  **not** copperDoseStamps, woolLastShearYearIndex, parasiteProgramme, care,
  mortalityDebt or predation → a replaced flock can launder history (F-04).
- Paddock `parasiteLoad` persists and decays only by rest days
  (`PARASITE_DECAY_PER_REST_DAY = 0.95`), never by rollover.

## Gate verdict

**Partially functional** — direct year rollover correctly preserves sheep state,
but the **restock/ownership-swap** path can launder copper, shear-year, parasite,
care, mortality-debt and predation history (F-04).
