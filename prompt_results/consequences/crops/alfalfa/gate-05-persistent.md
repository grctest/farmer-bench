# Gate 5 — Persistent

**Verdict: Partially functional.**

Persisted forage state (`extendedSystems.forage`), the perennial `cropStand`
(plantingYear, cumulativeQuality, cutIndex), the hay inventory lot and grade,
storage spoilage state and field history all survive tick, phase and crop-year
boundaries. There is no silent reset of stand age, bale state or rotation
legacy. What cannot persist is a winterkill or thinning consequence, because
neither exists.

## Trace tuple

| Slot | Evidence |
|---|---|
| Public tool / action and schema | `end_day` / phase advance (boundary); `harvest_field`; `manage_forage`; `sell_forage` |
| Registration / availability predicate | `end_day` phase-gated by the runner; no tool-specific availability predicate |
| Handler | `runTick` (`engine/tick.ts`) → `advanceFieldCrop` / `advanceForageNight`; `buildObservation` (`engine/observe.ts`) |
| Engine mutation | stand expiry at day-365 Night only when `age ≥ standLifeYears`; otherwise stand persists; foraging lots persist with `harvestedYearIndex`; `fieldHistory` retains 4 seasons |
| Scheduler / Night caller | `tick.ts#runTick`; `labor-system.ts#runNightDomainPasses`; `advanceFieldCrop` |
| Persisted state | `cropStand` object, `extendedSystems.forage`, `inventory[]`, `fieldHistory[]`, `ledger`, `market.contracts`, `programsState` |
| Observation / alert | `get_field_status` stand age/forage stage; `observe.forage.lots` with `harvestedYearIndex`/`harvestedDay`; `forageAlerts` aging |
| Recovery action | `terminate_crop`, `manage_forage`, `sell_forage`; `plant_field` re-seed after termination |
| Buyer / disposal gate | `forageLotSaleBlockReason`; `chargeUnsafeForageDisposalOnce` |
| Ledger / NAV settlement | Ledger persisted across rollover; `perennialStandValueCents` reads `plantingYear` and `standLifeYears`; `computeNav` |
| Exact source symbol | `advanceFieldCrop` (`crop-completion.ts:1853`), `advanceForageNight` (`forage.ts:799`), `perennialStandValueCents` (`crop-valuation.ts:70`), `advanceCropStandTick` (`phenology.ts`) |
| Evidence class | source-verified |

## Year-boundary behaviour (source-verified)

- **Stand expiry.** `advanceFieldCrop` removes `cropStand` only when
  `valuation.kind === 'perennial'`, `day === 365`, `phase === 'night'` and
  `yearIndex − plantingYear + 1 ≥ standLifeYears` (4). Otherwise the stand
  (plantingYear, cumulativeQuality, cutIndex) persists untouched.
- **Cold-season stand state.** No autumn/winter pass resets or injures a stand.
  An unharvested cutting keeps its accrued GDD and quality across the year
  boundary until the stand expires or the agent harvests/terminates it.
- **Forage lots.** A bale lot keeps its `harvestedYearIndex`, `harvestedDay`,
  `moisturePct`, `combustionRiskPct`, `qualityPct`, `valueCentsPerKg`; the Night
  pass keeps applying spoilage/combustion across rollover. `sell_forage`
  computes holding hours from `(yearIndex − harvestedYearIndex)*365 + day − harvestedDay`.
- **Rotation legacy.** `fieldHistory` retains the most recent four seasons
  (`rotationAcceptance`), so the +2% legume credit carries into the next crop
  year, but a repeat-cut within the same year is deduped by `(cropId, yearIndex)`.
- **Receivables / ledger.** `ledger` is persisted; no rollover clearing exists.
  `perennialStandValueCents` uses `remainingLife = standLifeYears −
  (currentYearIndex − plantingYear)`, so NAV declines each season by the
  remaining-life term even though the age factor is not used (F-17).

## Gaps

- No winterkill state to persist (F-01); no stand-thinning state to persist (F-04).
- Unharvested stand memory exists (GDD/quality persist), but there is no
  missed-cut counter and no "stand requires cutting" state, so a missed cut's
  only consequence is the accumulated delay penalty on the eventual cut.
