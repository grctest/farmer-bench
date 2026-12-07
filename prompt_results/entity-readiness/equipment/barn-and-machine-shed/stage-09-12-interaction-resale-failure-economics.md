# Stages 9-12: interaction, resale/NAV, failure recovery, economics

## Evidence matrix

| Stage | Tool/action & schema | Registration / availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 9 Housing capacity | `move_herd` | housing domain | `invokeMoveHerd` (339) | reduces capacity by failed barns | n/a | herd `housingId` | `HOUSING_FULL` | none | `housing.ts` (379-399) | source-verified |
| 9 Machine draw-out | `draw_out_machine` | machinery-logistics | invoke | clears `laidUp` | n/a | machine fields | refusal | none | `machinery-logistics.ts` (1764) | source-verified |
| 10 Resale | `sell_structure` / auction | machinery + auction | `machinery.ts` (807,1567); `machinery-auction.ts` (199) | removes asset | n/a | condition-based | n/a | posts once | `machinery.ts#resaleValueAtCondition` (488), `#auctionRealisedGrossCents` (1822) | source-verified |
| 11 Failure modes | `HOUSING_FULL`, `FENCE_DOWN`, `NO_COVERED_STORAGE`, `SHED_FAILED` | housing/machinery-logistics | handlers | none on refusal | n/a | unchanged | specific codes | n/a | `housing.ts` (235-247); `machinery-logistics.ts` | source-verified |
| 12 Economics | n/a | n/a | n/a | n/a | n/a | n/a | n/a | n/a | not verifiable | not re-probed |

## Trace notes

**Stage 9 - interaction (partial).** A failed barn removes 20 head of usable capacity in `move_herd`
(`housing.ts:379-399`). But `barnCapacityLossHead` counts a failed **machine_shed** as lost
animal housing too (`infrastructure-assets.ts:1141-1147`), so a broken shed reduces head
capacity it never provided. A laid-up machine can still be drawn out for field work
(`machinery-logistics.ts:1764-1800`).

**Stage 10 - resale, auction and NAV (functional).** Structure disposal prices from the
shared condition basis (`machinery.ts:488-513`) and the seeded hammer
(`machinery.ts:1822-1878`), both called from live handlers. Stored machinery is a separate
inventory, not double-counted in the structure's resale.

**Stage 11 - failure modes and recovery (partial).** Refusals are specific and
non-destructive (`HOUSING_FULL`, `FENCE_DOWN`, `NO_COVERED_STORAGE`, `SHED_FAILED`).
`assertStateInvariants` head-count/machine conservation was not read line by line.

**Stage 12 - profit and repeatability (not verifiable).** Fixed setup seed 42, current
ruleset, "standard diversified farm", 365 days. Not re-probed.
