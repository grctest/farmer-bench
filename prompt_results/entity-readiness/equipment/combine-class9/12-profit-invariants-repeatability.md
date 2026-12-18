# Stage 12 — Profit, invariants and repeatability

**Stage verdict: Not verifiable** (source arithmetic and wiring verified; no runtime probe, so no 365-day reconciliation or second-season replay is claimed)

Persona seed `combine-c9-audit`, ruleset `standard`, opening fleet omits `combine_class9`, horizon 365 days. No dispatcher probe executed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Purchase/lease, fuel, losses, rock, maintenance, repair, lay-up, sale post to ledger | machinery-system.ts, harvest.ts, machinery.ts, ledger.ts | source-verified | Wired |
| Graded bushels → receivables → NAV | `harvestToInventory`, `applyCombineLoss`, `market-sale-paths.ts#settledLotPriceCents`, `scoring.ts#scoreFarmRun` | source-verified | Wired |
| `assertStateInvariants` includes machine/loss state | `state/invariants.ts#assertStateInvariants`, `invariants-foundation.ts` (combine settings, grain tank, machine numeric bounds), `dispatcher.ts:1620` | source-verified | Confirmed |
| `scoreFarmRun` includes machinery assets/liabilities | `scoring.ts#scoreFarmRun`, `#computeDetailedNav`, machinery resale bucket | source-verified | Confirmed |
| Calibration 365-day clock persists across year boundary | `calibration.ts#calibrationOverdue` on absolute ordinals (`dayOrdinal`) | source-verified | Confirmed |
| Engine hours / condition persist; second season repeatable | `MachineState.engineHours`, `.condition`, `.calibrationDays` persisted; `applyMachineOdometer` unconditional Night pass | source-verified | Structurally supported; **not runtime-probed** |
| Guard paths fail safely | Stage 11 matrix | source-verified | Confirmed statically |
| 35-day lead and 45 L/h materially affect viability | catalog constants; buy horizon gate | source-verified | Confirmed |
| Used NAV defect quantified | `realisticResaleValueCents` arithmetic | source-verified | **C9-01** |
| Technical support vs economic viability reported separately | This document + README | source-verified | Done |

## Reconciliation skeleton (source-derived, not run)

1. **Acquire.** New 24,000,000¢ (35-day lead, must order by day 330) or used 12,600,000¢ (immediate, condition 58 / 2,000 h) or lease 540,000¢/month. One `equipment` debit / `cash` credit; used mints NAV ~5,220,000¢ (C9-01).
2. **Operate.** Each harvest pass burns `hours × 45 L × (1+uplifts)` from 700 L, accrues engine hours and condition wear (cold factor 4 / warm 0.5 × weather multiplier), and rolls breakdown/neglect/cold hazard capped 0.6.
3. **Lose.** `applyCombineLoss` haircuts graded lot quantity/value for rotor loss (base cleared only when calibrated) and cracked-grain dock; header mismatch 18%+5%; rock 25,000¢ + 2 days.
4. **Maintain/recover.** Service at 100 h / 500 km, repair with once-keyed ledger, lay-up 8,500¢, cold exposure capped at 6 nights/yr (C9-03 resolved).
5. **Settle.** `unload_grain` moves real lots to a bin; sale/auction nets condition/hours/age/noise gross minus 3% and 15,000¢ transport; `scoreFarmRun` values the fleet at the recorded resale basis with forced-liquidation haircuts.

## Invariants and scoring

- `assertStateInvariants` runs post-invoke on every mutation (`dispatcher.ts:1620`) and on night close / snapshot reads (`facade.ts#endPhase`), with machine numeric bounds, grain-tank bounds, combine-setting bounds and ledger balance checks in `invariants-foundation.ts`.
- `scoreFarmRun` always returns holding and forced-liquidation bases; machinery resale is a NAV input recomputed through `withRecomputedResale`, so condition/loss changes reach the score once. The scoring docs explicitly flag that machine NAV (un-haircut recorded resale) differs from the as-of sale quote (`realisticResaleValueCents`) — the same seam behind C9-01.
- A second-season replay would rely on persisted `engineHours`, `condition`, `calibrationDays` (absolute ordinals) and `coldExposureCount` (per-year reset); all are persisted fields, but no 730-day runtime replay was performed here.

## Technical support vs economic viability

- **Technical support:** largely complete and source-wired across all 12 stages; open items are C9-01 (used NAV basis), C9-TANK-OBS (grain-tank observability) and a non-applicable Low (C9-CAL-SCOPE).
- **Economic viability:** **not established.** No fixed-seed profit figure is claimed. Source-verified headwinds: the used unit loses ~59% of its price to NAV at acquisition (C9-01); a new unit needs a 35-day lead ordered by day 330; 45 L/h burn over a 700 L tank; and graded-bushel losses from settings/calibration. A committed artifact (reference-year baseline) records profitability flags on other seeds and is dated evidence, not proof for this entity.

## Limits

- No `bun test`, no check chain, no live model provider, no fixed-seed dispatcher probe (operator instruction). Runtime success, terminal-state reachability and second-season repeatability are **not claimed**.
- Source arithmetic proves the used-NAV defect and the cold-cap resolution; it cannot prove a dispatcher path succeeds.

Back to the [pack index](README.md).
