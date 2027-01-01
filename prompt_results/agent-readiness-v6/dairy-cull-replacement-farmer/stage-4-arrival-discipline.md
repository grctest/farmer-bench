# Stage 4 — Arrival discipline

> **Post-remediation status (2026-12-31):** DC-05 and DC-08 are implemented and verified — top-up purchases record `animalIds` and the arrival standstill is per-animal, while scoped deadstock rejections name `husbandry_task action:dispose`. The audit below is retained as the pre-remediation snapshot.

Trace purchase movements, the six-day arrival standstill, quarantine,
withdrawal and movement-certificate prerequisites before resale or processing.

Evidence class: `source-verified`. Runtime: not re-probed.

## Purchase movement

`buyLivestockFromSales` appends a movement row of `kind: 'purchase'` in both
paths — into an existing herd (`registry-livestock-sales.ts:2314-2322`) and on
a brand-new herd (`:2380-2390`) — with the clock day, counterparty
`breeding_stock`, and premises id. `appendHerdMovement` keeps the earliest
purchase row when the 256-row cap rolls other rows off, so the standstill stays
provable beyond page size (`livestock-movements.ts`, documented in
`lat.md/livestock-systems.md` line 111).

## Six-day arrival standstill

`livestock-husbandry.ts#arrivalStandstill` (`:1420`),
`ARRIVAL_STANDSTILL_DAYS = 6`:

- Reads the latest `kind: 'purchase'` movement on the herd (or
  `herd.purchaseOnFile` when no movement rows exist).
- If `elapsed < 6`, returns `{ blocked: true, code: 'STANDSTILL_BLOCK',
  daysRemaining }`.
- A starter herd with no purchase row is exempt.

Consumed by `livestock-sale-gate.ts#livestockSaleGate` (`:494`) at line ~553,
which every live-animal / auction / processor outlet funnels through (see
stage 5). Clearing tool named in the rejection:
`livestockSaleEnablingTool('STANDSTILL_BLOCK')` = `manage_livestock
action:standstill_status`.

**DC-05 (Medium): the standstill is herd-wide.** `arrivalStandstill` reads the
herd's latest purchase and the gate passes no `animalIds` to it. A single
replacement bought into a running dairy herd blocks **every** sale outlet for
the entire herd for six days — including old cows that were never purchased
that day. The turnover loop still works if the agent culls first and buys
later, but a top-up purchase silently freezes the whole herd's cull ladder for
six days with only a generic `STANDSTILL_BLOCK`.

## Quarantine

- `quarantine_herd` (`livestock.ts:210`, `quarantineHerd`) sets a bounded
  `quarantineUntilDay`.
- `livestockSaleGate` also checks `herdQuarantined(herd)` and
  `quarantineUntilDay > ordinal` → `QUARANTINE_BLOCK` with `pathogen` and
  `daysRemaining`, enabling tool `manage_livestock action:standstill_status`.
- `buyLivestockFromSales` migrates a retired herd's active stamps onto a
  replacement id via `migrateRetiredHerdStamps` (withdrawals always carry, a
  veterinary clearance only breaks disease/quarantine), so a herd swap cannot
  shed an active hold (`:2410-2435`).

## Withdrawal

`livestock-health.ts#checkLivestockSaleAllowed` (`:214`) reads persisted
`herd.treatments` and returns `withdrawalTicksRemaining` and
`blockingTreatmentId`. The gate returns `WITHDRAWAL_ACTIVE` /
`COHORT_MIXED_WITHDRAWAL` with the remaining ticks and a `withdrawalCause` view
when scoped by animal.

## Movement certificate

- `certificateForHerd(herd, ordinal)` (used in the gate at
  `livestock-sale-gate.ts:~760`): if the herd has movements on file but no
  valid certificate, the gate returns `CERTIFICATE_REQUIRED`, enabling
  `manage_livestock action:movement`.
- `issueMovementCertificate` blocks moves under standstill; the `unreported`
  escape only exists for layer/broiler `high_path_ai` and leaves an evasion
  marker so the gate prices the evasion rather than granting a free move.

## Gate parity across outlets

All live-head outlets route through `livestockSaleGate`:

| Outlet | Gate call |
|---|---|
| `cull_livestock` (`animal-care.ts:1055`) | `liveHeadSaleGateBlock` → `livestockSaleGate` |
| `manage_livestock action=sell` (`registry-livestock.ts:2883`) | `liveHeadSaleGateBlock` → `livestockSaleGate` |
| `manage_livestock action=auction` (`registry-livestock-depth.ts:286`) | `livestockSaleGate` (+ `lotFoodSafetyBlock`) |
| `manage_livestock action=processor_delivery` (`registry-livestock-depth.ts:529`) | `livestockSaleGate` (+ `lotFoodSafetyBlock`, residue test) |
| `send_to_processing` (`markets.ts:2013`) | `livestockSaleGate` |
| `process_livestock` (`animal-care.ts:~1307`) | `livestockSaleGate` |
| `sell_product` (product-lot outlets) | shared lot/product gates + hold + traceability |

The live-head refusal codes and enabling tools come from one authority:
`LIVESTOCK_SALE_GATE_CODES` and `livestockSaleEnablingTool`
(`livestock-sale-gate.ts:130-152`).

## Gate verdicts

| Gate | Result |
|---|---|
| Exposed | pass — purchase movement and gate states are published on `get_herd_status`/`get_observation` alerts |
| Reachable | pass — all outlets hit the same gate; standstill/quarantine/certificate clears exist |
| Executed | pass — movement rows persist on purchase; gate blocks synchronously |
| Effective | **partial** — herd-wide standstill blocks healthy, already-arrived cows (DC-05) |
| Observable | pass for herd-level codes; per-animal deadstock path lacks an enabling tool (DC-08) |
| Settled / durable | pass — the gate returns the same state/ledger; no partial cash |
| Repeatable | pass — per-day arithmetic from persisted movement rows |

## Residual observability gap (DC-08)

`parseAnimalScope` (`livestock-cohorts.ts:919-923`) returns
`{ error: { code: 'DEADSTOCK_NOT_SALEABLE', detail: { dead } } }` with no
`enablingTool`. `cull_livestock` / `sellLivestock` map that error to a rejection
that carries only `herdId` + `dead` ids. The herd-level gate path
(`livestock-sale-gate.ts:750`) now correctly names `husbandry_task
action:dispose`, and the prior Medium "F2" (naming `manage_livestock
action:depopulate`) is **resolved** in current source. Only the individual-scope
path is a dead end.

