# Stages 8–10: resale/NAV, failure modes, profit/repeatability

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
365 days. Runtime not re-probed.

## Evidence matrix

| Field | Stage 8 resale/NAV | Stage 9 failure modes | Stage 10 repeatability |
|---|---|---|---|
| Public tool/action | `sell_machine` (`machinery.ts:1445`) | guarded tools | tick/year |
| Registration & availability | machine owned/unleased | same | `runTick` |
| Handler | `machineSaleQuoteCents` | verdict refusals | invariants |
| Engine mutation | removes machine, posts cash | non-destructive | durable hours/condition |
| Scheduler/Night | NAV each tick | recovery | year boundary |
| Persisted state | `resaleValueCents` | unchanged on refusal | machine row |
| Observation/alert | sale payload | code + enabling tool | status |
| Ledger/NAV | cash/machinery/gain | no posting on refusal | `computeNav` |
| Exact symbol | `resaleValueAtCondition` `machinery.ts:488`; `auctionRealisedGrossCents` `:1822` | `machineCapabilityVerdict` | `scoreFarmRun` |
| Evidence class | source-verified | source-verified | source-verified / arithmetic |

## Stage 8 — Resale and NAV

- `resaleValueAtCondition` scales the full-condition basis by persisted
  condition (`machinery.ts:488-500`); `realisticResaleValueCents` adds
  hours/age depreciation and the 0.25 haircut (`:565-580`), and a leased unit
  is deliberately worth zero (`:570`).
- `auctionRealisedGrossCents` applies condition, hours, age, market noise and a
  reserve check (`:1822-1918`).
- The sale removes the machine row (`equipment-acquisition.ts:89-103`) and NAV
  includes a machinery bucket (`scoring.ts:801`), so the attachment is a
  separate asset, not folded into the loader.

## Stage 9 — Failure modes and recovery

| Failure | Code | Recovery |
|---|---|---|
| Missing attachment | `IMPLEMENT_INCOMPATIBLE` (`machine-capability.ts:454`) | `configure_machine` |
| Mismatched job | `WRONG_ATTACHMENT` (`application-constraints.ts:2033`) | pick a suitable attachment |
| Grounded site | `MACHINE_OUT_OF_SERVICE` / grounding verdict (`machine-capability.ts:122`) | wait/repair |
| Empty tank | reserve stall (`machinery-system.ts:423-429`) | refuel |
| Breakdown | `MACHINE_OUT_OF_SERVICE` | repair |
| Cold start | cold-start risk (`machinery-system.ts:380`) | lay-up/winter diesel |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` (`structures.ts:183` pattern) | `pay_off_lien` |

All refusals return the input state; none posts cash or mutates condition.

## Stage 10 — Profit, invariants and repeatability

A source reconciliation is: purchase/lease cost + fuel + service + repair +
switch hours versus the resale uplift a construct order creates
(`applyStructureConstruction` returns `resaleUpliftCents`,
`infrastructure-assets.ts:1508`). Because the base `skid_loader` is already
suitable for `dig/lift/carry` (`application-constraints.ts:1999`), the bucket
adds no capability the loader lacks; its economic value is therefore
unproven. No seed was run, so profitability and second-year repeatability are
**not verifiable**.

## Stage verdicts

| Stage | Verdict | Reason |
|---|---|---|
| 8 Resale/NAV | Fully functional | condition/hours truth, single settlement, separate NAV |
| 9 Failure modes | Fully functional | specific, non-destructive codes with next tools |
| 10 Profit/repeatability | Not verifiable | no run; construction value uncalibrated |
