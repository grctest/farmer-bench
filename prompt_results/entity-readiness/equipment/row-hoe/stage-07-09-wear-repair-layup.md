# Stages 7-9: repair, lay-up/cold start, crop interaction

Entity `row_hoe`. Seed 42, current ruleset, "standard diversified farm", 365 days.

## Stage 7 - Repair and parts

`repair_machine` exposes dealer/express/yard paths (`src/farmbench/tools/registry/machinery-repair.ts:43-405`).
`repairDowntimeDays` = 2/4 + parts (0/5/2) - express - yard, floor 1
(`src/farmbench/engine/machinery.ts:994-1022`); express 1.5x (`:977,1025-1037`); yard is
half cash with a stocked parts lot, 4 crew-hours and skill >= 0.5
(`machinery-repair.ts:136-142,205-243,276-301`); a pending repair cannot be re-claimed
(`:86-98`).

| Claim | Evidence | Class |
|---|---|---|
| Downtime arithmetic | machinery.ts:994-1022 | source-verified |
| Express/yard splits | machinery.ts:977,1025-1037; machinery-repair.ts:276-301 | source-verified |
| Pending-repair refusal | machinery-repair.ts:86-98 | source-verified |

Stage result: **fully functional**.

## Stage 8 - Winter lay-up and cold start

`lay_up_machine` posts 8,500c once and stamps protection with explicit non-destructive
codes (`src/farmbench/tools/registry/machinery-logistics.ts:1390-1559`;
`src/farmbench/engine/machinery-system.ts:2318`). Cold-start risk 0.25
(`machinery.ts:1491-1500`); per-night exposure capped at 8% (`:1525-1542`) and applied at
Night (`machinery-system.ts:2534-2611`).

| Claim | Evidence | Class |
|---|---|---|
| Lay-up cost/protection | machinery-logistics.ts:1513-1551 | source-verified |
| Cold-start 0.25, 8% cap | machinery.ts:1491-1542 | source-verified |

**Gap (RH-05b).** No six-exposure annual cap (`machinery-system.ts:2574-2582`), and Night
lay-up is automatic (`:2405`). Stage result: **mostly functional**.

## Stage 9 - Interaction with the crop and enterprise served

A completed `weed` order is settled by `applyFieldOperationCompletion`
(`src/farmbench/engine/crop-operations.ts:1609-1710`). It resolves the tool from the fleet
(`:1613`), reads the weed stage from the seedbank (`:1615`), reads row spacing from zones
(`:1617-1619`) and operator skill from the order (`:1620-1624`), and computes timing
outcome (`:1625-1631`; `src/farmbench/engine/application-constraints.ts:1053-1076`).
Allowed passes reduce the seedbank by 50% x efficacy x timing x resistance share
(`application-constraints.ts:1079-1091`; `crop-operations.ts:1692-1709`). Disallowed passes
*increase* the seedbank and add `sprayDamage` (`crop-operations.ts:1673-1690`).
Weed resistance is persisted on the field (`:1632-1641,1688,1707`).

| Claim | Evidence | Class |
|---|---|---|
| Weed pass mutates seedbank | crop-operations.ts:1692-1709 | source-verified |
| Injury from canopy/skill/row spacing | application-constraints.ts:1053-1076 | source-verified |
| Non-row / large-weed penalty path | crop-operations.ts:1673-1690; application-constraints.ts:923-939 | source-verified |
| Herbicide-resistance stamp persisted | crop-operations.ts:1632-1641 | source-verified |

**Gaps (enhancement pass, 2026-12-08).**
- RH-01 is **invalidated**: activation refuses a closed-canopy hoe pass with `CANOPY_CLOSED`
  (`src/farmbench/tools/registry-work-order-activation.ts:888-905`). The 0.75/0.6 efficacy
  and 0.06 injury (`application-constraints.ts:1054-1075`) remain only as the completion
  path for an order activated earlier.
- RH-02 remains, **narrowed**: row spacing below 0.3 m is now refused at activation with
  `ROW_SPACING_MISMATCH` (`registry-work-order-activation.ts:872-887`), but spacing is still
  read only from zone metadata (`:873-875`; `crop-operations.ts:1617-1619`) and there is no
  hoe-width fit check; the 0.04 injury path still covers marginal cases
  (`application-constraints.ts:1060-1074`).
- RH-03 is **invalidated**: a hoe on a non-row crop is refused at activation with
  `HOE_NON_ROW_CROP` before the order runs (`registry-work-order-activation.ts:845-871`);
  the completion penalty (`crop-operations.ts:1673-1690`) is no longer the first line of
  defence.

Stage result: **partially functional** (RH-02 remains; RH-05 is tracked in stage 8).
