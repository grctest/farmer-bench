# Stage 12 — Profit, invariants and repeatability

**Stage verdict: Partially functional (technical) / Not verifiable (economic).** The 365-day horizon, phase clock, invariant hub and scoring are live and generic machine state persists across ticks and years. No runtime-probed profitable pivot path exists, and a source-derived bound makes single-season recovery of the 12,000,000¢ outlay implausible [S + committed-artifact].

## Evidence matrix

| Claim | Evidence class | Source / symbol | Result |
|---|---|---|---|
| 365-day / 4-phase horizon and tick persistence | source-verified | `core/calendar.ts#DAYS_PER_CROP_YEAR:12`, `#TICKS_PER_CROP_YEAR:30`; `engine/tick.ts#runTick:80-106` | Pass |
| `assertStateInvariants` includes machines/field water | source-verified | `invariants.ts:462-490,795-803,896-903`; `invariants-sensing-marketing-water.ts:385-405`; every tick `tick.ts:102-104` | Pass |
| `scoreFarmRun` includes machinery + field effect | source-verified | `scoring.ts#scoreFarmRun`, `#computeDetailedNav` machinery bucket `:461-462`, liquidation haircut `:658`, `environmentalQualityBreakdown` | Pass |
| Second season persists hours/condition/service clock/lay-up | source-verified | `MachineState.engineHours/lastServiceEngineHours/calibrationDays/laidUp/layUpYearIndex` (`land-state.ts:33-70,78-80`); year rollover by `dayOrdinal(yearIndex,day)` (`machinery.ts:367-376`) | Pass |
| Guard paths fail safely | source-verified | saturated/zero-water branch (`water-rights.ts:975`), burst gate (`:922-937`), breakdown pause (`machinery-system.ts:262-275`), insured rejections return original state | Partial (burst stamp dead) |
| Financed second purchase after a sale | source-verified | `nextMachineId` scans live machines (`registry/machinery.ts:82-90`); `loanId = equipment-loan-${machineId}` (`:406`); `issueTermLoan` throws duplicate (`finance.ts:388-390`) → `HARNESS_ERROR` (`tool-codes.ts:697`) | **Fail (IP-10)** |
| Profitability of one pivot in a fixed-seed 365-day year | Not verifiable | No dispatcher probe; committed whole-farm seed-3 net `+431,722¢` (`README.md:3`); source-bound below | **Not verifiable (IP-09)** |

## Source-derived economic bound (no runtime claim)

- New price **12,000,000¢** (`equipment.json:451`); no used/lease (`equipment.json:452-453`, handlers at `registry/machinery.ts:335-341,705-712`) — the 28-day lead cannot be softened (deliberate constraint, not a defect).
- Direct resale basis `realisticResaleValueCents` (`machinery.ts:305-315`) = `resaleValueAtCondition` × `appraisalResaleCents` (`transaction-friction.ts:127-145`) with 25% haircut (`USED_MACHINE_SALE_HAIRCUT_PCT`, `machinery.ts:1143`). At condition 100 with near-zero hours, resale ≈ **9,000,000¢** → **≈3,000,000¢ capital loss** before any operating cost; at condition 90/200 h the loss is ≈4,224,000¢. Auction uses `fullConditionValueCents` as book with condition/hours/age/noise (`machinery.ts:1195-1248`) and nets 3% + 15,000¢ (`:1300-1318`), typically a smaller but still material loss.
- Operating debits: routine service `2% × 12,000,000 + 12,000 = 252,000¢` (`machinery.ts:166-172`), lay-up **8,500¢**, missed winterisation **65,000¢** (`water-rights.ts:568`), energy per pass `irrigationEnergyCostCents` (`:438-454`), pump fuel only if refuelled into the regime (stage 5).
- Yield upside ceiling: corn gross ceiling 220 bu/ac × 460¢/bu = **101,200¢/ac** (`catalog/data/crops/corn.json:59-67`, `catalog/economics.ts#grossRevenueCentsPerAcre:61-79`). The largest catalog parcel is 120 ac (`parcels.json:41-43`), so even a *total* corn gross on that field is ~12,140,000¢; covering a ~3,000,000¢ capital loss requires irrigation to recover ~25% of that field's entire potential yield with zero other costs — not demonstrated by any source-bound or committed artifact. The only profitable published whole-farm seed nets 431,722¢ total (`README.md:3`, committed-artifact). **Hence: no verifiable profitable pivot path; economic verdict Not verifiable.**

## Full trace

- **Public tool/action + schema.** `buy_machine`, `irrigate_field`, `activate_work_order`, `calibrate_equipment`, `refuel`, `schedule_maintenance`, `repair_machine`, `winterise_irrigation`, `lay_up_machine`, `sell_machine`/auction tools, `end_phase`/`advance_one_day`. Schemas per `input-schema-fallbacks.json#tools.*` plus `COMMON_TOOL_ARG_KEYS`.
- **Registration/availability.** All tools unique in `TOOL_REGISTRY`; `availableToolsForState` phase-gated; horizon guard at `dispatcher.ts:1198-1223` prevents `end_phase` crossing the final absolute day.
- **Handler.** Mutation tools return new state; dispatcher commits at `dispatcher.ts:1439-1511`; idempotency key couples `callId` + content hash (`tools.md:17`).
- **Engine mutation.** Per-stage mutations accumulate in `FarmState`; night systems run via `runTick` with invariant validation.
- **Scheduler/Night caller.** Systems run in canonical order (`systems.ts`/`tick.ts`); machinery Night pass at `machinery-system.ts:301-314`.
- **Persisted state + invariants.** `assertStateInvariants` every tick; snapshots/scoring at year boundary; machinery resale in NAV.
- **Observation/alert.** `get_observation`/`buildObservation` projects deadlines, work orders, opportunities, cash runway (`lat.md/tools.md:22-24`).
- **Ledger/NAV settlement.** `postLedgerEntry` (`ledger.ts`) with `assertLedgerBalanced`; `scoreFarmRun` dual basis; `terminalSettlementPosting` only on forced-liquidation basis (`season/attempt.ts`, `scoring.md:19`).
- **Exact source symbols.** `core/calendar.ts`; `engine/tick.ts#runTick`; `engine/state/invariants.ts#assertStateInvariants`; `engine/scoring.ts#scoreFarmRun#computeDetailedNav#forcedLiquidationNav`; `engine/machinery.ts#realisticResaleValueCents#auctionRealisedGrossCents#auctionSettlement`; `catalog/economics.ts#grossRevenueCentsPerAcre`; `tools/registry/machinery.ts#buy_machine#nextMachineId`; `engine/finance.ts#issueTermLoan`.

## Gate assessment

Exposed Pass · Reachable Pass · Executed Pass · Effective Pass (generic) / Fail (pivot-specific) · Observable Pass · Settled Pass · Repeatable **Fail (financed re-buy)** / Economic **Not verifiable**.

## Finding links

`IP-09`, `IP-10`, `IP-02`, `IP-03`. Economic claim labelled **source-verified arithmetic / committed-artifact**; nothing in this stage is **runtime-probed**.
