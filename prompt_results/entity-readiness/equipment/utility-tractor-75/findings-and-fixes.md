# Findings and fixes — Utility tractor (75 hp) (`utility_tractor_75`)

All findings are **source-verified** against current `src/`. Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior pack).

## F-EQ-01 [Low] `dieselQuoteCentsPerL` citation drift from `fuel-pricing.ts`

**Status:** open

**Evidence (source-verified):** The prompt/design map cites `src/farmbench/engine/fuel-pricing.ts#dieselQuoteCentsPerL`; no such export exists there (that file holds `FUEL_BULK_DISCOUNT_TIERS:4`, `DIESEL_PRICE_CENTS_PER_L:10`, `FUEL_DELIVERY_FEE_CENTS_PER_L:12`, `fuelBulkDiscountRate:15`, `fuelDeliveryCostCents:31`). The live function is `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL:1152`, consumed by `tools/registry/machinery-logistics.ts:519`, `tools/registry/inputs.ts:954` and `engine/observe.ts:229`. Documentation-only drift; the refuel quote itself is state-derived and correct.

**Exact fix:** Update the prompt/design citation to `engine/machinery.ts#dieselQuoteCentsPerL` (or re-export from `fuel-pricing.ts` while keeping one implementation).

**Positive regression scenario:** A symbol lookup on the first cited file resolves; `refuel` still quotes a state-derived price.

**Negative regression scenario:** A stale citation no longer points at a file without the symbol; no second price implementation appears.

## F-EQ-03 [Low, partially resolved] Catalog travel-speed rating reaches switch-trip math only

**Status:** open (partially resolved)

**Evidence (source-verified):** `catalog/data/equipment.json:13` publishes `working_speed_kph: 30` for `utility_tractor_75`; `engine/machinery.ts#travelSpeedKphFor:663` is called from `tools/registry/machinery-configure.ts:241` and `tools/registry-work-order-activation.ts:1468` for attach/header switch travel. Current `tools/registry-work-orders.ts:734-747` derives field-work speed from the implement/header catalog row with a `PUBLISHED_WORK_SPEED_KMH = 6` fallback (`:277`); the tractor's own 30 kph does not drive field-work planning — expected because field speed is implement-governed.

**Exact fix:** Document the power-unit-speed (switch travel) vs implement-speed (field work) split, or derive power-unit speed at the planning site if it should influence field plans; echo ignored caller `speedKmh`.

**Positive regression scenario:** A plan with a catalog implement shows its catalog speed; switch travel shows the tractor's 30 kph.

**Negative regression scenario:** A caller `speedKmh` label cannot override a resolved catalog row; removing the row falls back to 6 kph without a crash.

## Resolved since the prior pack (no longer a finding)

- **F-EQ-02 — stale `applyMachineOdometer` doc claim: RESOLVED (source-verified).** `lat.md/machinery-labor.md:61` now states the odometer writer runs in the unconditional night pass in every ruleset, with `recordMachineDistanceKm` the realism-only writer; matches `engine/machinery-system.ts:525,1501`.
- **Caller-controlled prices / double NAV on repair / unwired lay-up / missing auction fee: RESOLVED (source-verified).** Prices derive from catalog/state; repair uses a stable full-condition basis (`machinery.ts:400,477,912`); `lay_up_machine` posts 8,500¢ (`machinery-system.ts:1496`); auction fees are engine-derived (`machinery.ts:1427,1429,1435`). `CHANGELOG.md:3-13` is committed-artifact evidence of remediation only.

## Finding count

Open: **2** (both Low). Resolved/now-fixed: **5**. No Critical/High/Medium finding reproduces on current source.
