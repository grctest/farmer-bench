# Findings and fixes — The chisel plow (12 ft) (`chisel_plow_12ft`)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired positive and negative regression scenario. All findings are source-verified; none was runtime-probed.

| ID | Severity | Status | Title |
|---|---|---|---|
| CH-NOTILL-TIMING | Medium | Open | No-till refusal is enforced only at booking, not at activation/dispatch/completion |
| CH-USED-NAV | Medium | Open | Used purchase mints NAV ~58.6% below its price |
| CH-LAYUP-AUTO-CASH | Low | Open | Night auto-lay-up posts 8,500¢ with no cash guard the public tool enforces |
| CH-TRAFFIC-DOC | Low | Open | `lat.md/weather.md` trafficability wet threshold drifted from code constants |

Counts: Critical 0, High 0, Medium 2, Low 2.

---

## CH-NOTILL-TIMING — No-till refusal is enforced only at booking

**Severity:** Medium  
**Status:** Open  
**Stage:** 9 (also touches 2 and 11)

**Claim.** `createOperationWorkOrder` refuses `operation === 'till'` on a no-till field with `TILLAGE_SYSTEM_CONFLICT` (`tools/registry-work-orders.ts` L967–977). No other till path re-checks `tillageSystemForbids`: `tools/registry-work-order-activation.ts#activateOperationWorkOrder`, `engine/scheduler/machine-capability.ts#machineCapabilityVerdict` and `engine/crop-operations.ts#applyFieldOperationCompletion` all omit it. Because `set_tillage_system` (`tools/registry/field-work.ts` L1702) can change the field after an order is booked, a till order booked on a conventional field and then executed after switching to `no_till` still settles full residue/compaction/seedbed/failed-stand effects and posts fuel/wear — a silent compliance-gate bypass. The prompt requires a no-till field to refuse the till order rather than silently accept it.

**Evidence.** Source-verified: `tillageSystemForbids` callers are only `registry-work-orders.ts` L967, `engine/coop-system.ts` L1040/L1251, `tools/registry/machinery/hire-contractor.ts` L306. `applyFieldOperationCompletion` L1833–2039 reads `effectData`/depth/calibration but never `field.tillageSystem`. `machineCapabilityVerdict` L565–610 checks mount/hp/capability, not tillage policy.

**Fix.** `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` — add `TILLAGE_FORBIDDEN_OPERATIONS` / `tillageSystemForbids(field, order.operation)` against the still-current `FieldState` and return `TILLAGE_SYSTEM_CONFLICT` (same code as booking, with `enablingTool: 'set_tillage_system'`). Mirror the guard in `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` at the head of the `order.operation === 'till'` branch as a last-writer defence, returning `state` unchanged when the field is now no-till, so a stale booked order cannot settle soil. Keep the single code and reason string from `engine/tillage-policy.ts#tillageConflictReason` so all three surfaces agree.

**Regression scenarios.**

- Positive: Book a `till` order on a conventional field, switch the field to `no_till` before activation, then attempt activation/dispatch. The order is refused with `TILLAGE_SYSTEM_CONFLICT` naming `set_tillage_system`, no fuel is burned, no cash/soil changes, and the agent can cancel or revert the system.
- Negative: A `till` order booked and executed on a conventional or reduced-till field still activates and produces residue/compaction/seedbed changes; a field already no-till is still refused at booking with the identical code and reason.

---

## CH-USED-NAV — Used purchase mints NAV ~58.6% below its price

**Severity:** Medium  
**Status:** Open  
**Stage:** 10 (USED-BASIS caveat in the prompt)

**Claim.** A used unit costs 735,000¢ but is minted with `fullConditionValueCents = equipment.purchase_price_cents` (1,400,000¢), condition 58 and 2,000 h. `realisticResaleValueCents` then applies condition, 40% hours wear, 10% age depreciation and the 25% used haircut, so NAV at acquisition is 304,500¢ — 430,500¢ (58.6%) below the cash paid and about half the 600,000¢ opening-fleet resale anchor. The catalog row and `get_machinery_status` show the used price and resale but not the minted haircut basis, so an agent cannot reconcile cash paid against NAV gained from published readouts. This is the USED-BASIS caveat and is reported rather than declared a correctness bug; the haircut is an intentional flip-prevention design in `appraisalResaleCents`.

**Evidence.** Source-verified arithmetic: `tools/registry/machinery.ts` L1162–1196; `machinery.ts#realisticResaleValueCents` L580–595; `engine/transaction-friction.ts#appraisalResaleCents` L122–137; `scoring.ts` L780–783 (NAV = sum of `resaleValueCents`). `lat.md/scoring.md` L23 acknowledges the machinery-NAV-vs-sale-quote split for the opening fleet.

**Fix.** `src/farmbench/engine/machinery.ts#realisticResaleValueCents` (or expose a dedicated used-basis helper): publish the minted used NAV and the price-to-NAV delta in `get_machinery_status` after purchase (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, status branch L638–830) so the loss is observable at the moment of acquisition; optionally stamp a `usedBasisCents`/`acquisitionNavCents` on the minted `MachineState` and label it in `get_nav_breakdown` as a `basis`-tagged machinery line. Do not remove the haircut: keep flip-prevention intact.

**Regression scenarios.**

- Positive: Buying the used chisel plow and immediately reading `get_machinery_status` shows the 304,500¢ minted resale and an explicit `acquisitionNavDeltaCents = -430,500`; a subsequent `sell_machine`/auction reconciles to the same minted basis with no second haircut.
- Negative: Buying a new unit at 1,400,000¢ still books full resale value at day 0 (no haircut until wear), and a used→immediate-sale flip never realizes more than the published condition/hours basis; the opening fleet's 600,000¢ resale anchor is unchanged.

---

## CH-LAYUP-AUTO-CASH — Night auto-lay-up posts 8,500¢ with no cash guard

**Severity:** Low  
**Status:** Open  
**Stage:** 8

**Claim.** `machinery-system.ts#applyMachineLayUp` sets `const automatic = true` and, for every idle machine during freezing season with a covered shed, posts an 8,500¢ `repairs`/`cash` ledger line (L2442–2512) without the `state.finance.cashCents >= MACHINE_LAY_UP_COST_CENTS` check that the provider-visible `lay_up_machine` tool enforces (`machinery-logistics.ts#layUpToolEntry` L1611–1620, `INSUFFICIENT_FUNDS`). A cash-constrained farm can therefore be charged by the unsolicited Night path while an explicit identical request is refused, which is material agent friction and an inconsistent guard.

**Evidence.** Source-verified: `machinery-system.ts` L2442–2512 vs `machinery-logistics.ts` L1611–1620; both use `MACHINE_LAY_UP_COST_CENTS = 8_500` (`machinery-system.ts` L2356).

**Fix.** `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` — add the same cash guard before `applyEffects`: when `next.finance.cashCents < MACHINE_LAY_UP_COST_CENTS`, skip the posting and emit a once-keyed `LAY_UP_DEFERRED` notice naming `borrow_operating_line`; do not stamp `laidUp`/`layUpThroughYearIndex` so the unit can be retried after funds arrive. Factor the cash check into a shared helper used by both the tool and the Night path so they cannot drift again.

**Regression scenarios.**

- Positive: With cash ≥ 8,500¢ and a covered shed, both the explicit `lay_up_machine` tool and the Night auto path lay up the plow exactly once, post one 8,500¢ line, and protect it from cold exposure across the year boundary.
- Negative: With cash < 8,500¢, both paths refuse with `INSUFFICIENT_FUNDS`/`LAY_UP_DEFERRED` and no ledger line, no `laidUp` stamp, and cold exposure still applies; refunding and retrying succeeds once.

---

## CH-TRAFFIC-DOC — `lat.md/weather.md` wet trafficability threshold drifted

**Severity:** Low  
**Status:** Open  
**Stage:** 3

**Claim.** `lat.md/weather.md` L80 says trafficability has "a ~95% field-capacity wet threshold", but current `engine/soil.ts` uses `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85` and `TRAFFICABILITY_MAX_WFPS = 0.75` (L404, L412), with `soilTrafficabilityReason` returning `saturated` at either bound (L466–476). The live gate is correct and source-wired; only the design-doc number is stale, which can mislead an agent reasoning about the worst till window. This audit does not modify `lat.md/`.

**Evidence.** Source-verified (`soil.ts` L404/L412/L466) versus design doc (`lat.md/weather.md` L80).

**Fix.** `lat.md/weather.md#Work windows` — replace "~95% field-capacity wet threshold" with "an 85% plant-available-water or 0.75 water-filled-pore-space ceiling (`engine/soil.ts#TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION`, `#TRAFFICABILITY_MAX_WFPS`)". Owner of `lat.md/` applies the doc edit; no code change.

**Regression scenarios.**

- Positive: An agent reading the updated weather doc predicts the same wet refusal as `soilTrafficabilityReason` on a saturated field and defers the till pass.
- Negative: A dry, workable field remains `trafficable` and a frozen (<2 °C) field remains refused; the doc change does not alter any runtime gate or hash.

---

## Resolved since prior audit (verified in current source; not re-reported as open)

- **CH-DUP-BUY (prior Medium):** `tools/registry/machinery.ts#duplicateEquipmentAcquisition` L593–600 now scans all owned machines with no starting-fleet exemption, so a second `buy_machine`/`lease_machine` of `chisel_plow_12ft` is refused. (Newer than the prompt's caveat list.)
- **CH-COLD-CAP (prior Medium):** `machinery.ts#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` (L1609) is enforced by `machinery-system.ts#applyMachineColdExposure` L2643, with per-year `coldExposureCount`. (Newer than the prompt's "cap absent" caveat.)
- **COMMON-06:** `recommendationId` admitted for `buy_machine` with snake_case alias in `input-schema-fallbacks.ts` L1366–1375.
- **COMMON-08:** `lay_up_machine` is provider-visible with explicit `NO_COVERED_STORAGE`/`SHED_FAILED` codes and one 8,500¢ ledger line (`machinery-logistics.ts` L1517–1693).
- **"Invariants only at effect/tick boundaries":** `runner/dispatcher.ts` L1618–1625 calls `assertStateInvariants` on post-invoke state.
- **F-EQ-02:** `applyMachineOdometer` runs in the unconditional Night pass in every ruleset (`machinery-system.ts` L671).
- **Depth-calibration / failed-stand seam:** `crop-operations.ts#applyFieldOperationCompletion` reads `calibrationOverdue('cultivator_depth')` and applies `CULTIVATOR_DEPTH_SEEDBED_FACTOR` (L1864–1878); failed stands are actually removed (L1972–1997).
- **CAP-OBS:** `get_machinery_status` publishes `workingWidthM`, `workingSpeedKph` and `acresPerHour` (`machinery.ts` L685–687).

Back to the [pack index](README.md).
