# Stage 11 — Profit, invariants and repeatability

**Verdict: Not verifiable (source-only audit; runtime economics not re-probed).**
Source evidence proves the loss is load-bearing and that state survives ticks/year
boundaries; it cannot prove a profitable white-mould path on any seed, and no
fixed-seed 365-day treated-vs-untreated season was executed by operator instruction.

| Gate | Result | Basis |
|------|--------|-------|
| E/R/X | pass (static) | Tools and engine paths are source-live (stages 1–10). |
| F/O/S | pass (static) | Loss reaches lot/NAV; invariants run each tick; resistance persists across years via work orders. |
| P | **not verifiable** | No fixed-seed dispatcher probe / no second season run; no profitability number claimed. |

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Note |
|-------|---------------------|----------------|------|
| Loss reaches NAV | `crop-completion-harvest.ts:1367–1379,1465–1469`; `scoring.ts:771–773`, `#scoreFarmRun` 1291 | source-verified | Lot `valueCents` summed into inventory NAV; both bases from `scoreFarmRun`. |
| Tick persistence | `tick.ts#runTick` 83–120; `CANONICAL_SYSTEM_ORDER` 26–43 | source-verified | Agronomy before observation/scoring; `assertSummaryInvariants` always, full `assertStateInvariants` by default. |
| Resistance carryover | `agronomy.ts#fieldMoaResistance` 628–675 (prior-year orders) | source-verified | Prior-year streaks folded; year boundary resets current-year streak. |
| Profile id carryover | `agronomy.ts:2066–2079`; `crop-completion-harvest.ts:1203,1353` | source-verified | `settledPestProfileId` on `cropQuality` reused at harvest. |
| Year rollover | `crop-completion-harvest.ts#HarvestSummaryRecord` upsert (docs `crops.md` 62–70) | committed-artifact/source-verified | Harvest summaries survive rollover (4-year retention). |
| Fixed-seed economics | no white-mould lane executed | not re-probed | Reference lens artifact uses seed `3` generally (`scoring.md` 91–101, committed-artifact), not a white-mould treatment lens. |

## Source-derived reconciliation (not a runtime result)

For a soybean stand at full GDD, canopy 1, a ≥16 h wet day and no inoculum:
`diseaseInfectionPressure = 1 × 1 × 1 × 0.6 = 0.6` (stage 2). Untreated harvest:
`diseaseFactor = 1 − 0.6 × 0.22 = 0.868` (~13.2% value loss, grade US No. 2).
Treated (recent fungicide): persisted pressure `0.18`, factor `0.9604` (~4.0% loss).
Night charge: `2,800 × acres` cents. Net benefit depends on realized yield × price ×
acres; **the sign on any particular seed is not established** because the season was
not replayed. The stamped `pestEconomics` uses 0.55 efficacy and therefore reports a
different benefit than the realized 0.3 factor (WM-01).

## Repeatability

- Determinism is structural: weather is seed/day/field stream-addressed
  (`weather.md` 5, `lat.md/crops.md` 7); pest growth uses a seed/field/crop hash
  (`agronomy.ts:914–918`); resistance and profile ids are rebuilt from persisted
  work orders. A second season on soybean would inherit resistance via
  `priorYearSpraysByMode`.
- Invariants: `assertFieldChemicalState` bounds resistance 0–1 (`invariants.ts:701–719`);
  `assertStateInvariants` runs after every tick (`tick.ts:116–118`). No white-mould
  pressure invariant exists, but all producers clamp 0–1.

## Findings

- **WM-06 (Low):** no fixed-seed white-mould treated-vs-untreated economics lane/
  runtime evidence. Per operator instruction this was **not** re-probed; economic
  viability remains unestablished. Fix: add a fixed-seed lens (proposed scenario in
  [findings-and-fixes.md](findings-and-fixes.md)).

## Resolved since prior audit

The prior verdict "not verifiable / economics unmeasured" is unchanged and is now
explicitly attributed to the no-runtime-probe constraint rather than a missing path.

**Evidence class:** **source-verified** for mechanics; **committed-artifact** for the
general reference-year seed note; **not re-probed** for any runtime/economic result.
