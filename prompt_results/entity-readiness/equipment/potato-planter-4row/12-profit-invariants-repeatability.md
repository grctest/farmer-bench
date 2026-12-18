# Stage 12 — Profit, invariants and repeatability

**Stage verdict: Not verifiable** (source-only audit; no fixed-seed 365-day run executed).

## Evidence matrix

| Material claim | Source symbol / file | Evidence class | Result |
|---|---|---|---|
| A fixed-seed 365-day run can be reconciled through purchase/lease, seed, N, diesel, attach/travel, calibration, service, parts, lay-up and resale against the booked stand/grade | All stages 1–10 paths traced above | source-verified | Paths are individually wired; the **aggregate run was not executed** (tests/probes forbidden), so no profit figure is claimed |
| Invariants and snapshots survive tick/phase/year boundaries | `state/invariants.ts#assertStateInvariants` (cash/ledger parity 247, 1234–1235; machine refs 934–940; finite resale 1568–1577); `runner/dispatcher.ts:1620` post-invoke | source-verified | Static guard present; no multi-day replay performed |
| `scoreFarmRun` includes the asset or proceeds, never both | `scoring.ts:780–781, 893, 952, 975`; `equipment-acquisition.ts#sellMachine` removes the machine | source-verified | Confirmed statically |
| A second season proves condition/hours/service/calibration memory persist | `machinery.ts#withRecomputedResale`, `machineServiceOverdue`, `calibrationOverdue` with year/day ordinals; year rollover in `scoring.ts`/`clock.ts` | source-verified | Memory fields are persisted; **second-season behavior not re-probed** |
| Guard paths fail safely | Stage 11 trace | source-verified | Confirmed statically |

## Technical support vs economic viability

- **Technical support: Partial.** Every named helper in the prompt has a live caller, with two exceptions recorded as findings: zonal plant settlement ignores planter calibration (PP4-ZONE-CAL, High) and the Night lay-up pass auto-charges without an explicit request (PP4-AUTO-LAYUP, Medium). The published order rate is pre-condition (PP4-ORDER-RATE, Low). None of these are harness crashes or money mints.
- **Economic viability: Not established.** The planter costs 2,600,000¢ new (1,365,000¢ used, 58,500¢/month lease) and is absent from the opening fleet. A new order carries a 28-day lead, which for a day-112+ order is refused before cash moves. The 200 lb/ac N target and 2200 lb/ac seed rate are visible, but no executed season proves the potato stand/grade repays the acquisition, fuel, service, parts, lay-up and resale chain. Neither generic reference profitability nor the committed `pp4-acceptance` artifact proves this machine's profitability; the artifact is a unit regression, not a 365-day run.

## Reconciliation ledger (static, not executed)

| Cost/credit leg | Authority | Settlement point |
|---|---|---|
| Purchase 2,600,000¢ / used 1,365,000¢ | `machinery.ts#buy_machine` (890–892) | one ledger debit `equipment` / credit `cash` |
| Lease 58,500¢/month × 12 | `equipment-acquisition.ts#leaseMachineCostCents` | `lease_payment` post at `lease_machine` |
| Seed 2200 lb/ac × acres | `input-market.ts#consumeSeedInventoryForPlantOrder` | first bind, `seed` debit / `inventory` or `cash` credit |
| N at 200 lb/ac | `catalog/data/crops/potato.json#nitrogen_reference_lb_ac`, `get_nutrient_status` | advisory target; fertiliser work order posts its own ledger leg |
| Diesel 120¢+15¢/L, bulk tiers | `machinery.ts#dieselQuoteCentsPerL`, `#machineFuelBurnL` | scheduler fuel posting per active order |
| Attach/travel 0.5 h / 8 kph | `machinery.ts#ATTACH_SWITCH_HOURS`, `#travelSpeedKphFor` | `switchHoursPending` debited at dispatch |
| Calibration (planter, 365-day) | `calibration.ts#planterSeedErrorPct` | worker-hours + stand consequence (whole-field path) |
| Service 100 h / 500 km | `machinery.ts#machineMaintenanceCostCents` | Night `repairs` debit floored at NAV |
| Repair parts/downtime | `machinery.ts#machineRepairQuote` | once-keyed `repairs` debit, cash/inventory credit |
| Lay-up 8,500¢ | `machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` | one ledger debit `repairs` / credit `cash` |
| Resale/auction | `machinery.ts#machineSaleQuoteCents`, `#auctionRealisedGrossCents`, `#auctionSettlement` | `sell_machine` removes asset; NAV counts proceeds once |

## Exact symbols

`runner/dispatcher.ts#invokeToolCore`; `engine/state/invariants.ts#assertStateInvariants`; `engine/scoring.ts#scoreFarmRun`; `engine/machinery.ts#withRecomputedResale`, `#machineServiceOverdue`, `#auctionRealisedGrossCents`; `engine/calibration.ts#calibrationOverdue`; `engine/crop-completion.ts#applyPlantCompletion`.

## Disclosure

No `bun test`, `npm test`, CI check, fixed-seed dispatcher probe or live model provider was invoked. All conclusions are source-verified static traces; committed artifacts are cited as dated evidence only.

Back to [index](README.md).
