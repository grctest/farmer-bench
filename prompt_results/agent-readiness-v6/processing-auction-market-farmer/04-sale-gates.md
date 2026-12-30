# Stage 4 — Sale gates

**Stage verdict: Functional — all outlets converge on the shared gate; rejections are non-destructive and carry a resolvable enabling tool.**

## Shared authority

`livestockSaleGate` (`src/farmbench/engine/livestock-sale-gate.ts:494`) returns a `LivestockSaleGateResult` with `allowed`, `code`, `reason`, `enablingTool`, `daysRemaining`, `withdrawalTicksRemaining`, `blockingTreatmentId`, `blockedIds`, `certificateId`, `clinicalSick`, and procedure/welfare fields. Codes are the closed set `LIVESTOCK_SALE_GATE_CODES` (`livestock-sale-gate.ts:76`). `livestockSaleEnablingTool` (`:127`) maps each code to a resolvable action.

Order inside the gate (deliberate, documented): clinical sickness → working-animal → arrival standstill (`arrivalStandstill`, 6-day `ARRIVAL_STANDSTILL_DAYS`) → disease quarantine (`herdQuarantined`) → bought-in quarantine (`quarantineUntilDay`) → material-vector episode / pending marker → reportable standstill/control-zone radius → withdrawal (`saleGateForHerd` → `checkLivestockSaleAllowed` → `withdrawalTicksRemaining`) → deadstock → movement certificate (`certificateForHerd`) → broiler maturity (unless `allowImmatureLiveSale`).

## Outlet parity

| Outlet | Gate call | Scope | Non-destructive on refusal | Enabling guidance |
|---|---|---|---|---|
| `cull_livestock` (`animal-care.ts:1005`) | `liveHeadSaleGateBlock` (`registry-livestock.ts:2690`) → `livestockSaleGate` with `animalIds` | animal or herd | yes (no `removeHead` before gate) | from gate, plus `domainCode: DEADSTOCK_NOT_SALEABLE` for deadstock |
| `process_livestock` (`animal-care.ts:1270+`) | `livestockSaleGate` directly | animal or herd | yes | from gate |
| `send_to_processing` (`markets.ts:2008`) | `livestockSaleGate` | herd | yes | from gate |
| `manage_livestock action=auction` (`registry-livestock-depth.ts:284`) | `livestockSaleGate` with `allowImmatureLiveSale: true` | herd | yes (returns at gate) | from gate |
| `manage_livestock action=processor_delivery` (`registry-livestock-depth.ts:523`) | `livestockSaleGate` | herd | yes | from gate |
| `manage_livestock action=sell` (`registry-livestock.ts:2883`) | `liveHeadSaleGateBlock` | animal or herd | yes | from gate |
| `sell_product` (`registry-livestock-sales.ts:481`) | `lotFoodSafetyBlock` + `lotSettlementGuard` + `livestockProductGateBlock` + `livestockLotWithdrawalBlock` + `residueTestAcrossLots` | per lot | yes (returns before inventory decrement) | `manage_livestock action=inspect`; `traceabilityComplete`/withdrawal codes |
| `sell_product` with `channel: processor` + live head | also calls `livestockSaleGate` (`registry-livestock-sales.ts:1537`) | herd | yes | gate guidance |

Evidence: **source-verified**. The lot gate uses `lotWithdrawalProbe` (lineage-scoped; untraceable lot falls back to species-wide `matchingWithdrawalActive`), so a clean lot is not condemned by another herd's treatment and an untraceable lot fails closed.

## Gate parity findings

- **Standstill/quarantine/withdrawal/deadstock/certificate parity holds across live-animal outlets**: each live outlet calls `livestockSaleGate` (or `liveHeadSaleGateBlock`, a thin wrapper). Evidence: **source-verified**.
- **Deadstock enabling tool is resolved in current source.** `livestockSaleEnablingTool('DEADSTOCK_NOT_SALEABLE')` returns `husbandry_task action:dispose` (`livestock-sale-gate.ts:143`), and `husbandry_task` is a registered provider-visible tool (`animal-care.ts:370`) whose handler accepts `dispose` (`isCareTask`, `animal-care.ts:683`). The historical "`manage_livestock action:depopulate`" mapping is no longer present. Evidence: **source-verified**.
- **`sell_product` is lot-based, not herd-gate-based.** It enforces lot quarantine, lot settlement (lien/grade), product gate, traceability and withdrawal, plus residue testing, rather than re-running the herd gate; a live-head processor pickup additionally runs `livestockSaleGate`. This is consistent with `sell_product` selling inventory lots rather than live animals. Evidence: **source-verified**.
- **Standstill-evasion fine is a deliberate side-effect of a cleared gate**, posted once via `postEvasionFine` and `livestockEvasionFineOnceKey`. A blocked gate does not post it.

## Roll-back / recovery

- Rejected: gate returns the input state (or the once-keyed fine state), no head removed, no cash posted.
- Retry: safe; the gate is idempotent and withdrawal clocks only expire.
- Enabling path published for every refusal (`manage_livestock action:standstill_status|treat|movement|inspect|feed`, `husbandry_task action:dispose`, `manage_predation action:assign_guardian`).
