# Stage 8 — Profit, invariants and repeatability

## Stage verdict

**Partially functional (source-verified).** The ledger posting, settlement ordering, persistence across tick/phase/year and repeat-year seeded pressure all exist. The economic result is not viable as currently calibrated (VOLE-01), and a second-season path works in source but cannot be demonstrated without a runtime probe. No runtime 365-day run was authorized or executed.

## Technical support (separate from economics)

| Gate | Result | Evidence |
|---|---|---|
| Cost settlement | `install_wildlife_control` debits `crop_protection` (expense account, `ledger.ts`) and credits `cash` via `postLedgerEntry`; `finance.cashCents` is re-derived from the ledger balance. One posting per install, before which all guards run. | source-verified |
| Scouting settlement | `scout_wildlife` posts the same `crop_protection`/`cash` pair after the observation is recorded; zero-fee for the unseamed all-zero path. | source-verified |
| Damage settling into yield | `fieldPestQuality` → `advanceFieldCrop` (`pestQuality`) → `seasonQualityIndex` → `cumulativeQuality` → `biologicalYield` and harvest grade/test weight. Persisted on the field, not a caller label. | source-verified |
| Ledger/NAV | Controls are pure operating expense (no capital asset). No NAV revaluation is expected; the expense reduces net margin. Nothing posts twice because install is synchronous and single-ledger-entry. | source-verified |
| Invariants | `invariants-extra.ts` bounds controls ≤ 4, observations ≤ 12, days 1..365, values 0..1; `assertSummaryInvariants` runs every tick and full `assertStateInvariants` on the default `runTick`. | source-verified |
| Persistence across tick/year | `field.wildlife` is part of `FieldState`; `agronomy` spreads `...field` forward. Control elapsed days use `(yearIndex − installedYearIndex) × 365 + day − installedDay`, so persistence and expiry cross the year boundary correctly. Pressure re-seeds per `yearIndex` and per field id. | source-verified |
| Repeat season | `wildlifePressure` includes `clock.yearIndex` in `rngPhaseCoordinate`, so year 1 gets a fresh seeded draw but the same seasonal band; controls persist until their `persistenceDays` elapse (e.g. a `rodent_control` installed day 330 is still active on year+1 day 20). | source-verified |
| Terminal state | No wildlife-specific terminal state; the loop ends with the normal season/harvest path and wildlife records valid under invariants. | source-verified |
| Runtime 365-day proof | **Not performed.** `runtime-probed` evidence is absent by design (no operator authorization). | — |

## Economic result (separate)

The live system is not economically viable for `vole` as calibrated:

1. **Guard overstates benefit.** For any vole pressure ≥ 0.03, `wildlifeTreatmentDecision` reports `preventableLossCentsPerAcre = 11,160` and `netBenefitCentsPerAcre = 9,760` (40 ac: 446,400¢ / 390,400¢), regardless of pressure (VOLE-01, Stage 3). `treat` is effectively `pressure ≥ 0.125`.
2. **Live ceiling is far smaller.** At pressure 1.0 every day of the season, the live per-day quality path yields at most `0.77%` corn yield loss (`0.95^0.15`), `1.12%` soybean, `1.32%` potato. With `rodent_control` (0.62 efficacy, `remaining = 0.38`), the avoided loss at the absolute ceiling is ≈ `0.48%` corn (~`480¢/acre` at `100,000¢/acre`), while the control costs `1,400¢/acre` and scouting costs another `62.5¢/acre` (2,500¢ / 40 ac). Net expected economics are negative in the maximum case and more negative at realistic pressure.
3. **Seasonal timing deepens the gap.** Vole's `peakDay: 30` and `spreadDays: 120` put the seasonal band in days 0–149. A typical row-crop planted around day 100–120 overlaps only the tail (`seasonal ≤ 0.42` on day 100, `0` after day 149), so realized loss is well below the ceiling above.
4. **Conclusion.** Even if a seed with high pressure triggers the threshold, the live path cannot repay the control. Reported technical support and economic viability are separate: the loop is mechanically supported but economically mis-priced.

## Source-derived reconciliation table (corn, 40 ac, seed `farmbench`, p = 1 all season)

| Item | Live path | Guard |
|---|---:|---:|
| Daily pest quality without control | 0.9500 | — |
| Season quality factor without control | 0.99231 | — |
| Season quality with `rodent_control` (0.62) | 0.99718 | — |
| Yield loss avoided | ≈ 0.487% ≈ 487¢/acre | 11,160¢/acre |
| Control cost | 1,400¢/acre | 1,400¢/acre |
| Net benefit | ≈ −913¢/acre | +9,760¢/acre |

(Values are source-derived arithmetic; `biologicalYield` linearly scales with `cumulativeQuality`, so the percentage of biological yield equals the quality ratio difference.)

## Gate checklist

| Gate | Result |
|---|---|
| Exposed | Pass. |
| Reachable | Pass. |
| Executed | Pass by source trace; runtime unverified. |
| Effective | Partial — damage reaches persisted yield/grade; grid channel blind (VOLE-03). |
| Observable | Partial — hidden truth leak (VOLE-02). |
| Settled / durable | Pass — ledger, invariants, cross-year elapsed days correct. |
| Repeatable / economical | Repeatability passes in source; economics fail (VOLE-01). |

## Findings tied to this stage

- **VOLE-01** — High.
- **VOLE-03** — Medium, grid channel.
