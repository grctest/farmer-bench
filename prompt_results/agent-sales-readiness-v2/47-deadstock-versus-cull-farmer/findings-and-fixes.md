# Findings and fixes - 47 deadstock-versus-cull farmer

| id | Severity | Title |
|---|---|---|
| FB-47-01 | Low | Live cull sale ignores caller price instead of rejecting it |
| FB-47-02 | Low | Night waste inspection uses a fixed 0.5 carcass severity for the deadstock deadline |
| FB-47-03 | Low | Deadstock sale gate reads individual records only, not outstanding death movements |

---

## FB-47-01 - Low - Live cull sale ignores caller price instead of rejecting it

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock` (2742-2754, 3017-3021).
- **Why:** `priceCentsPerHead`/`priceCentsPerKg` are silently moved into `ignoredArgs` and the sale returns `OK`. `priceDefaulted` is always true. An agent can believe its price was used; contrast `sellLivestockProduct`, which rejects price args with `INVALID_SALE` (`registry-livestock-sales.ts:519-531`).
- **Exact fix:** return `INVALID_SALE` with `reason: 'cull price is state-derived'` for any supplied price arg, or emit a typed `IGNORED_ARGUMENT` warning.
- **Positive regression scenario:** supplying a price returns the warning/rejection and the engine quote still settles.
- **Negative regression scenario:** omitting price keeps the current payload.

---

## FB-47-02 - Low - Night waste inspection uses a fixed 0.5 carcass severity for the deadstock deadline

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/waste-system.ts` (662) versus `src/farmbench/engine/livestock-husbandry.ts#disposalClock` (1506, 1585-1586), `#staleDisposalClock` (1572-1600) and `src/farmbench/engine/observe-views.ts` (1170-1176).
- **Why:** the inspection judges overdue deadstock at `deadStockDeadlineHours(0.5)` = 48 h while every other path uses the herd's condition severity (24-72 h). A diseased carcass with severity 0.9 gets a 67 h deadline everywhere except the inspection that actually charges the missed duty.
- **Exact fix:** compute `deadStockConditionSeverity({healthPct: herd.healthPct, diseaseSeverity: herd.disease?.severity})` per herd in the inspection loop and use it for `deadStockDeadlineHours`.
- **Positive regression scenario:** a high-severity carcass is not charged by inspection before its condition-derived deadline.
- **Negative regression scenario:** a healthy carcass (severity 0.5) keeps the current 48 h behavior.

---

## FB-47-03 - Low - Deadstock sale gate reads individual records only, not outstanding death movements

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/livestock-sale-gate.ts:673-688` (filters `herd.individuals` for `status/healthStatus === 'dead'`); `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` (1761-1772); disposal clock in `src/farmbench/engine/livestock-husbandry.ts#staleDisposalClock` (1572-1600).
- **Why:** if a death exists as a `movements` record but no individual is marked dead (legacy/aggregate state, imported snapshot), the sale gate does not see it, even though the disposal clock does. In the fixed `individual` detail mode deaths do mark individuals (`livestock-cohorts.ts:592-593`, `livestock-detail-tick.ts:454-455`), so this is a robustness gap rather than a live exploit.
- **Exact fix:** in the sale gate, also block when `staleDisposalClock(herd, clockOrdinal)` is non-null (undisposed death past deadline), independent of individual records.
- **Positive regression scenario:** a herd with a movement-only death past deadline is refused for sale.
- **Negative regression scenario:** a herd with all deaths disposed keeps selling normally.
