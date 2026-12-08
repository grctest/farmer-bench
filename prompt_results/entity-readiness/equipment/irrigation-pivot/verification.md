# Irrigation pivot verification

## Method

- Source-first audit of `/workspace/farmer-bench` on 2026-12-07 via direct reads and grep. No `lat` CLI, no `bun test`, no dispatcher probe, no model provider.
- Every prompt-cited symbol was located in the current tree before use.

## Sources read

- `src/farmbench/catalog/equipment.ts`, `src/farmbench/catalog/data/equipment.json` (`irrigation_pivot`)
- `src/farmbench/engine/equipment-acquisition.ts`
- `src/farmbench/engine/machinery.ts` (wear, service, breakdown, repair, auction, fuel, cold start)
- `src/farmbench/engine/machinery-system.ts` (Night pass, lay-up, maintenance, cold exposure, calibration)
- `src/farmbench/engine/water-rights.ts` (feasibility, settlement, winterisation, burst)
- `src/farmbench/engine/water-operations.ts#waterSystemStatus`
- `src/farmbench/engine/scheduler/machine-capability.ts`, `scheduler/capacity.ts`
- `src/farmbench/tools/registry/machinery.ts`, `machinery-configure.ts`, `machinery-repair.ts`, `machinery-logistics.ts`, `machinery-auction.ts`, `field-work.ts`, `registry-work-orders.ts`, `infrastructure.ts`
- `src/farmbench/engine/fuel-pricing.ts`, `calibration.ts`, `yield.ts`, `agronomy.ts`
- Design intent from the `lat.md` section names cited in the prompt.

## Evidence classes used

source-verified (all findings); no committed-artifact, runtime-probed or historical claims.

## Claims not verified

- 365-day profitability and terminal-state reachability.
- Whether the dispatcher accepts every argument alias end to end.
- The exact economic weight of the double energy channel (IP-M3).

## Runtime probes not performed

None. All runtime behaviour is "not re-probed".

## Prior-audit items checked

| Item | Status |
|------|--------|
| COMMON-06 `recommendationId` | Resolved in `fallbackArgKeysFor` |
| COMMON-08 lay-up no-op | Resolved - `lay_up_machine` returns explicit codes |
| Invariants at effect/tick boundaries | Resolved - dispatcher runs `assertStateInvariants` on post-invoke state |
| F-EQ-02 odometer in realism ruleset only | Resolved - unconditional Night pass |
| No-calibration-seam | Resolved - irrigation calibration kind at 180 days |
| Winter-fee caveat | **Still open** - IP-M1 |

## Enhancement pass

- **Re-verified from current source:** IP-M1 (`WINTERISATION_COST_CENTS` posting at `registry-work-orders.ts:2354-2370` before activation; `MACHINE_LAY_UP_COST_CENTS = 8_500` at `machinery-system.ts:2318`), IP-M2 (`machine-capability.ts:336-350` optional `installedFieldId` guard; `machinery-configure.ts:107-118`), IP-M3 (pivot diesel burn `machinery-system.ts:390-418` plus pumping electricity `water-rights.ts:1770-1791`), IP-L1 (decay at `machinery-system.ts:2574-2593`, 8% nightly cap at `machinery.ts:1537-1541`), IP-L2 (`yield.ts:88-99` advisory; `agronomy.ts:228-241` live).
- **Could not be re-verified:** 365-day profitability, dispatcher alias acceptance, and the economic size of the double energy channel - runtime not re-probed.
- **Queries used:** grep `WINTERISATION_COST_CENTS|MACHINE_LAY_UP_COST_CENTS|WINTERISATION_DEADLINE_DAY`, `installedFieldId`; reads of `registry-work-orders.ts:2265-2427`, `machine-capability.ts:315-359`, `machinery-system.ts:340-450,2385-2604`, `water-rights.ts:925-1044,1725-1794`, `machinery.ts:1480-1542`, `yield.ts:80-109`, `agronomy.ts:175-244`, `catalog/data/equipment.json:527-553`.
- **Evidence-class summary:** all enhancement dispositions are source-verified. No committed-artifact, runtime-probed or historical claims were added; runtime behaviour remains "not re-probed".
