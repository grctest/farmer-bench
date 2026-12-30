# Stage verdict matrix — potato PVY and blackleg (provisional)

Each row is decided against the section-3 gates: Exposed → Reachable → Executed → Effective →
Observable/recoverable → Settled/durable → Repeatable/economical. Evidence class is
`source-verified` unless noted.

| # | Stage | Status | Decisive reason |
|---|---|---|---|
| 1 | Identity and profile | Partially functional | Both keys resolve separately with the published constants and `provisional: true`; both are shadowed by `potato_late_blight` at equal pressure, and `potato_blackleg` is never selected. |
| 2 | Pressure and infection model | Partially functional | `pestDegreeDaysForDay`, `leafWetnessHours`, `diseaseInfectionPressure` implement the published math, but the only persisted infection caller (`cropWeatherStress`) excludes provisional profiles, so zero pressure reaches potato state for these keys. |
| 3 | Advisory-only separation | Functional (as a disclosure boundary) | `pestDailyGrowth` and `projectResistanceTrajectory` are advisory; `pestLossBand`/`pestTreatmentDecision` feed observation/settlement. The provisional profiles are correctly never credited as settlement, but `pestDailyGrowth` has zero callers at all. |
| 4 | Live settlement path | Not functional | `advancePestPressure`, `cropWeatherStress` and the harvest branches never select `potato_pvy`/`potato_blackleg`; potato harvest settles `potatoBlightPressure` (late blight) only. |
| 5 | Economic threshold and treatment | Partially functional | `economicThresholdPressure`/`pestTreatmentDecision` compute a correct PVY break-even ~3.5% from catalog crop value, but booking charges `potato_late_blight`'s 4,200¢/acre via `treatmentProfileForGuild`, never 3,800/3,200. |
| 6 | Crop loss and quality | Not functional | No persisted PVY/blackleg pressure field, no grade or yield effect, no sale-outlet consequence beyond existing late-blight grade. |
| 7 | Resistance across seasons | Functional mechanism, not entity-specific | `resistanceFactorAfterSpray` is live through `fieldMoaResistance` and persists prior-year streaks; no PVY/blackleg-specific resistance exists because the profiles have no settlement. |
| 8 | Beneficial and wildlife interaction | Partially functional | `cropRelevantBeneficialSuppression` and `wildlifeFieldFactor` are live in settlement quality, but no beneficial targets PVY/blackleg and `pestProfileIdsForPressure` excludes provisional profiles. |
| 9 | Observation and alerts | Partially functional | Forecast/desk alerts disclose `provisional`; `scout_field`'s `epidemiology` block omits the provisional label; `pestObservationAlerts` cannot fire for these profiles; no stage window is disclosed. |
| 10 | Failure modes and recovery | Partially functional | Cash, label, PHI/REI/buffer, duplicate and resistance gates are specific and non-destructive; the out-of-stage/out-of-label interaction for a provisional profile is untested and mis-attributed to late blight pricing. |
| 11 | Profit, invariants and repeatability | Not verifiable | No live PVY/blackleg loss or cost to reconcile; invariants bound generic resistance and quality but cannot prove a per-entity season. |

## Overall

**Not functional** — the two provisional profiles exist as community data and advisory text but
never complete an operational loop: no pressure is persisted for them, no loss or grade is applied,
no PVY/blackleg treatment cost is charged, and `potato_blackleg` is unreachable.
