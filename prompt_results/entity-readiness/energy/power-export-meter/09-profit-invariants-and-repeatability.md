# Stage 9 — Profit, invariants and repeatability

**Verdict: Partially functional; runtime profitability Not verifiable.**

Source-derived arithmetic reconciles metered kWh × 0.5 × 8¢/kWh against the posted cash, and the state machine supports a second year. Invariants and `runTick` protect the meter across ticks and year boundaries. The opt-in `extendedSystems.power.availabilityFactor` NAV bucket is priced only in its opt-in path and never silently credits export. Two gaps remain: the unsettled export receivable is not in NAV (PE-NAV-RECEIVABLE), and no fixed-seed 365-day run was executed, so economic viability is not established.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Status |
|---|---|---|---|
| Reconciliation formula | `powerExportQuoteCents` L616 + `settlePowerExport` L703–716 ledger pair | source-verified (arithmetic) | Confirmed |
| On-farm contracted cash separate | `settleEnergyContracts` L980–1013 posts `max(floorCents, contractedKwh × buy)` behind `energy-settlement:` once key | source-verified | Confirmed |
| Second-year persistence | `lastSettledYearIndex` (diversified-enterprises.ts L1041), `exportCreditSequence`/`lastExportSequence` (power-system.ts L558, L743–744) carry across `advancePhase` rollover (`clock.ts` L125–130) | source-verified | Confirmed |
| Tick/year-boundary invariants | `runTick` L109–118 asserts summary + full invariants; `invariants-extra.ts` L367–407 validates meter fields | source-verified | Confirmed |
| Opt-in NAV bucket only | `applyPowerAvailabilityBucket` gated by `powerAvailabilityBucketEnabled` (power-system.ts L217–230); `computeNav` haircut only when `availabilityFactor < 1` (scoring.ts L680–687); `lat.md/scoring.md` records it as the sole opt-in producer, neutral by default | source-verified + committed-artifact | Confirmed |
| Export receivable not in NAV | `computeNav` uses `accountBalance(state,'receivables')`; no `exportMeterKwh` contributor (`scoring.ts` L811, L901) | source-verified | Confirmed (finding PE-NAV-RECEIVABLE) |
| Runtime 365-day seed run | none executed | not probed | Not verifiable |

## Source-derived reconciliation (one-year worked example)

Let a single converted solar site have `capacityKw = 12`, `performanceRatio = 0.8`, condition 100 (factor 1), and a settled season solar total `S` MJ/m².

- `kwhGenerated = round(12 × 0.8 × S / 3.6 × 1)` (`energyKwhForDay`, diversified-enterprises.ts L108–117; `settleEnergyContracts` L956–960).
- `exportKwh = round(kwhGenerated × 0.5)` → credited to meter (`creditPowerExportMeter`, power-system.ts L524–565).
- `quote.creditCents = round(exportKwh × 8)` (`powerExportQuoteCents` L607–617).
- `settlePowerExport` posts `cash debit / other_income credit` of exactly `quote.creditCents` once (`L703–716`), sets `exportedKwh += exportKwh`, `exportCreditTotalCents += creditCents`, clears `exportMeterKwh`.

For `S = 1,000`: `kwhGenerated ≈ 2,667`, `exportKwh = 1,333`, export cash `= 10,664`¢. The on-farm leg (`contractedKwh = 1,334`, floor = `annualRevenueCents × 0.4 × 0.5`) is a **separate** posting and is not part of this meter reconciliation. The arithmetic holds by construction; it is **not** a runtime observation.

## Repeatability (source-derived)

- **Year 1:** `settle_energy_contracts` settles site-year 0, credits meter (sequence 1), `sell_power_export` posts once.
- **Year 2:** new once keys (`energy-settlement:<site>:1`, `power-export-settlement:1:2`), fresh credit sequence; the site settles again and the meter settles again. `lastSettledYearIndex`, `exportedKwh`, `exportCreditTotalCents`, `lastExportDay` persist through `clock.ts#advancePhase` because no year rollover resets `extendedSystems.power` or `diversified`.
- **Guard paths:** replay within a year is `ALREADY_SETTLED`; below-zero/NaN kWh is rejected by `creditPowerExportMeter` (`!Number.isFinite(kwh) || kwh <= 0` → unchanged state); invalid meter fields throw in invariants rather than corrupt state.

## Technical support vs economic viability

- **Technical support:** supported by source — every mechanic, gate, posting and persistence path is wired. Two source-visible frictions remain (findings below).
- **Economic viability:** not established. The formula proves the meter pays the advertised 8¢/kWh on the 50% share; it does not prove a full 365-day season is profitable on any seed. No runtime probe was performed and no committed artifact prices this entity's profitability (`lat.md/scoring.md` notes reference-year profitability is negative on its fallback seed; that is generic, not entity-level).

## Fix pointers

- PE-NAV-RECEIVABLE: add an export-receivable bucket to `computeNav` from `powerExportQuoteCents(state).creditCents`, neutral at zero; since settlement clears `exportMeterKwh`, no double count.
- PE-NO-SETTLEMENT-DEADLINE: publish a deduped deadline/alert when `exportMeterKwh > 0`, naming `sell_power_export`, emitted from the Night/observation path with a year+sequence key.

Both fixes and paired regression scenarios are detailed in `findings-and-fixes.md`.

Back to the [pack index](README.md).
