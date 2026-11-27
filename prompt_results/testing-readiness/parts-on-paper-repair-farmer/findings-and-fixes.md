# Findings and fixes — parts-on-paper repair farmer

Severity-ranked, source-verified defects for the repair-reality lens. "High" = a caller can mint NAV or bypass an engine authority; "Medium" = real wiring/observability defect; "Low" = documentation or evidence note. Proposed fixes are prose only — **no source, test, config, golden or `lat.md/` file was modified; no live provider was invoked; no runtime probe was run** (filesystem `EIO` in the audit window).

---

## Critical

None. Paper repairs are rejected with `INSUFFICIENT_INVENTORY`, and the quote basis is stable.

---

## High

None source-verified. The low-book-value NAV compounding described in [[lat.md/validity-evidence.md#Baselines]] is closed: `repairQuoteCents` uses the stamped full-condition basis (`machinery.ts:386,395,855`; `shop.ts:271`) and NAV moves once through `withRecomputedResale` (`machinery.ts:360-366,453`). `needs runtime confirmation` for concrete seed-1 before/after numbers.

---

## Medium

### PR-1 — `standard` runs expose only an upkeep reserve proxy, so deferred debt is cosmetic in the primary ruleset
- **Evidence:** [[lat.md/machinery-labor.md#Acquisition and auctions]] states "`get_upkeep` returns only the reserve proxy in `standard`, so deferred-upkeep debt is cosmetic there"; [[lat.md/enterprise-economics.md#Upkeep, insurance, and lending]] states `applyUpkeepDeferredAccrual` is a T8 Night observer posting and is **realism_v1 only**. The haircut authority exists (`upkeep.ts:265-269`) but the observable/accrual seam does not in standard.
- **Where:** `src/farmbench/engine/upkeep.ts:262-269`; `src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual`; `src/farmbench/tools/registry/machinery-logistics.ts` (`get_upkeep`).
- **Proposed fix:** publish the derived `deferredDebtPoints`, `assetDebtHaircutPct` and accrued debt in `get_upkeep` for `standard` too (read-only; no new posting), or document explicitly in [[lat.md/machinery-labor.md#Inputs and upkeep]] that the haircut is not realized in standard scoring. Do not change golden hashes without a comparability review.

### PR-2 — A plain `repair` job can be opened on a service-due machine and then classified `service`, with no external confirmation
- **Evidence:** `openRepairJob`'s `kind` argument defaults to `'repair'` (`shop.ts:238-240`), but `:283-286` overrides it to `'service'` whenever `machineHoursUntilService(machine) <= 0`. Completion then resets `lastServiceEngineHours`, `odometerKm` and `maintenanceScheduled` (`:353-359`) using any on-hand part, with no inspection identity.
- **Where:** `src/farmbench/engine/shop.ts:238-240,283-286,353-359`.
- **Proposed fix:** require the `service` kind to be explicitly requested (or to reference the `maintenanceDue` item id), and refuse an implicit upgrade with a `SERVICE_ITEM_REQUIRED` domain code. Keep the hour-based service and the dated inspection as separate item kinds, as the docs already require.

---

## Low

### PR-3 — `dealerRepairQuoteCents` uses a different basis from the shop; the distinction is documentation-only
- **Evidence:** `machinery.ts:875-884` uses `resaleValueAtCondition` by design, documented at `:869-873`; the shop uses `fullConditionValueCents` (`shop.ts:271`). An auditor comparing the two numbers without the comment could mistake the dealer path for the compounding bug that was fixed.
- **Proposed fix:** cross-link the two helpers in [[lat.md/machinery-labor.md#Machinery wear]] so the deliberate difference is explicit.

---

## What held (regression-safe behavior)

- `onHandParts` excludes in-transit arrivals (`shop.ts:182-189`) and `openRepairJob` rejects with `INSUFFICIENT_INVENTORY` (`shop.ts:256-258`; code registered at `tool-codes.ts:276,693`).
- One part is consumed at open and one balanced cash posting is made (`shop.ts:276-278,314`); completion posts `costCents: 0` (`shop.ts:368`).
- `completeRepairJob` refuses unknown/completed/unready jobs with `NOT_FOUND`, `ALREADY_CONTAINED`, `NOT_READY` (`shop.ts:338-343`) and applies the shared `repairMachine` condition gain (`:348`).
- The quote uses a stable full-condition basis (`machinery.ts:386-395,855-867`) and the condition gain is capped at 20 (`shop.ts:259`).
- `assetDebtHaircutPct` is bounded at 30% (`upkeep.ts:262-269`); `dueWindowOpen` is an inclusive persisted window (`upkeep.ts:149-152`); a done item cannot be deferred twice (`upkeep.ts:155-161`).
- `maintenanceDue` keeps machine hour-based service separate from dated infrastructure inspections (`shop.ts:203-229`).
- No source, fixture, golden or documentation file was changed; no provider was called; no runtime result is claimed.
