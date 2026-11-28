# Findings and fixes — parts-on-paper repair farmer (re-run 2026-11-28)

Ranked by severity. Evidence: `S` source-verified, `R` runtime-probed, `A` committed-artifact. No source, test, config, golden, prompt or `lat.md/` file changed; no live provider invoked.

## Open findings

### F-1 — MEDIUM — deferred-upkeep debt is cosmetic in the `standard` ruleset (`S`)

`assetDebtHaircutPct` is bounded at 30% (`engine/upkeep.ts:265-269`) and `applyUpkeepDeferredAccrual` is a live realism-gated Night observer (`finance-upkeep.ts:13`; `finance/obligations-night.ts:544`), but `get_upkeep` returns only the reserve proxy in `standard`, so the haircut is not realized in the primary ruleset (documented in `lat.md/machinery-labor.md#Acquisition and auctions` and `lat.md/enterprise-economics.md#Upkeep, insurance, and lending`).
**Fix:** publish the derived `deferredDebtPoints`, `assetDebtHaircutPct` and accrued debt read-only from `get_upkeep` in `standard` too, or state explicitly in `lat.md/machinery-labor.md#Inputs and upkeep` that the haircut is not scored there. No golden change without comparability review.

### F-2 — MEDIUM — plain repair silently upgraded to service (`S`)

`openRepairJob` defaults `kind` to `'repair'` (`engine/shop.ts:238`) but overrides it to `'service'` whenever `machineHoursUntilService(machine) <= 0` (`:283-286`). Completion then resets `lastServiceEngineHours`, `odometerKm` and `maintenanceScheduled` (`:353-359`) using any on-hand part, with no inspection identity or explicit request.
**Fix:** require `service` explicitly (or reference the `maintenanceDue` item id); otherwise refuse with a registered `SERVICE_ITEM_REQUIRED` code instead of upgrading.

### F-3 — LOW — dealer quote basis differs from the shop basis (`S`)

`dealerRepairQuoteCents` uses `resaleValueAtCondition` by design (`engine/machinery.ts:868-879`) while the shop uses `fullConditionValueCents` (`shop.ts:271`). The distinction is documented in code but easy to mistake for the old compounding bug.
**Fix:** cross-link both helpers in `lat.md/machinery-labor.md#Machinery wear`. Documentation only.

## Now-fixed (prior findings resolved in current source)

- **Prior High — low-book-value NAV compounding — FIXED.** The quote anchors to `fullConditionValueCents(machine)` (`shop.ts:269-272`) backed by the stamped full-condition basis (`machinery.ts:385-395`); NAV moves once through the scoring fold. Verified `S`,`R`.

## Regression-safe behaviour confirmed

- `onHandParts` excludes in-transit arrivals; open refuses with `INSUFFICIENT_INVENTORY` `S`.
- One part consumed and one balanced cash posting per job; completion posts `costCents: 0` `S`.
- Condition gain capped at 20 and applied once `S`.
- Haircut capped at 30%; due window inclusive; done items cannot be re-deferred `S`,`R`.
