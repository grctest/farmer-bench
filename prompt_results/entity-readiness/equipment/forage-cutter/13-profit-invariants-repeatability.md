# Profit, invariants and repeatability.

## Scope

Reconcile a fixed-seed 365-day year through purchase or lease, diesel, attach/travel, service, parts, lay-up and resale against the early-cut premium, rain haircuts and cover N actually booked. Repeat a second season to prove condition, hours, service, cutting memory and forage quality persist, then prove guard paths fail safely. Do not infer cutter profitability from the scripted reference or one seed; report technical support and economic viability separately.

## Evidence class and reference run

- Evidence class: **source-verified** for structure/persistence; **no economic result** (no runtime probe was run).
- Declared reference configuration if a probe were run: seed `farmbench`, `standard` ruleset, canonical opening state from `buildStartingState`, 365-day horizon (four phases/day).

## Verdict for this stage

**Not verifiable economically (source-only).** The mechanical cycle and its persisted state are present and reproducible in principle, but a fixed-seed 365-day reconciliation was not executed, so cutter profitability is not established.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Cost/revenue lines exist and post once | Purchase/lease (`buy_machine`, `lease_machine`), diesel (`machineFuelBurnL`/`refuel`/`deliveredFuelPriceCentsPerL`), attach/travel (`ATTACH_SWITCH_HOURS`, `switchHoursPending`), service (`runScheduledMaintenance`), parts/repair (`repair_machine`), lay-up (`lay_up_machine` 8,500), resale/auction (`sell_machine`, `auctionSettlement`) | source-verified | All wired |
| Value lines exist | Early-cut 1.08, delay −1.5%/day floor 0.75, rain ×0.85, cover N credit (`cover_mix.json`), bale quality multiplier | source-verified | All wired |
| State persists across year | `machinery.machines` (condition, engineHours, lastServiceEngineHours, odometerKm, calibrationDays, laidUp/layUpYearIndex), `extendedSystems.forage` (windrows, lots, tests, budget), `field.lastForageCutYearIndex` | source-verified | Persists in `FarmState` |
| Second-season semantics | `machineLaidUpForYear` compares `layUpYearIndex`; `forageCutBlockReason` compares `lastForageCutYearIndex` to current year | source-verified | Prior-year lay-up/cut does not block new season |
| Guard paths fail safely | See stage 12 | source-verified | Non-destructive |
| Invariants | `assertStateInvariants` post-invoke + `runTick`; `assertForageState` in hub | source-verified | Enforced |
| Fixed-seed 365-day reconciliation | — | **not verified** | Would require an operator-authorized dispatcher probe |
| Economic viability | — | **not verified** | Not inferable from source; one seed would still not establish profitability |

## What would close this stage

1. A minimal fixed-seed (`farmbench`) 365-day dispatcher probe through purchase → 7-day lead → mow/rake/bale on an alfalfa field → service/repair → lay-up → resale, recording cash, NAV, forage quality and hours.
2. A second-season probe to confirm condition, hours, service, cutting memory and forage quality persist.
3. A guard-path probe (out-of-scope crop, full storage, dry tank, grounded, cold start) confirming non-destructive refusals and invariants.

## Notes

- Technical support and economic viability are reported separately in [README.md](README.md).
