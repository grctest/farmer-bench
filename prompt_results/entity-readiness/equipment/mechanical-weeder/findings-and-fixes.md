# Findings and fixes — Mechanical weeder

No runtime probe was performed; all findings are source-derived.

## WEED-01 (Medium, open) — Cultivation does not move the herbicide-resistance treadmill

- **Location:** `src/farmbench/engine/crop-operations.ts:178` `weedResistanceForOrder` (mechanical stamp), vs the chemical resistance model in `src/farmbench/engine/application-constraints.ts` / `pests.ts` (`resistanceFactorAfterSpray`).
- **What the prompt claims:** resistance-treadmill state moves when chemical control is skipped in favour of cultivation.
- **What the source does:** a completed weed pass stamps `field.weedResistance` (mode `weeder`/`hoe`, same-mode streak, cross-field carrier via an uncleaned machine) and discounts that pass's efficacy. It never touches the herbicide-resistance factor.
- **Why it matters:** mechanical weeding has no resistance-relief benefit in the model; the agent cannot reduce chemical resistance by cultivating.
- **Fix:** when a mechanical pass completes, apply a bounded reduction to the chemical resistance state (or record a `chemicalResistanceRelief` on the field) using the existing `resistanceFactorAfterSpray` scale, and disclose it.
- **Positive regression:** repeated mechanical passes on a field lower the chemical resistance factor relative to continued spraying.
- **Negative regression:** an uncleaned shared machine still carries its mechanical streak; the caller's resistance labels remain ignored.
- Re-verified: `src/farmbench/engine/crop-operations.ts:178-249` stamps only `field.weedResistance`; the chemical resistance path is `resistanceFactorAfterSpray` in `src/farmbench/engine/application-constraints.ts:1805` consumed by `agronomy.ts:663,714` and `pests.ts:1218` (source-verified).

## HOE-01 (Low, open) — Row-spacing/canopy refusals incomplete

- **Location:** `src/farmbench/tools/registry-work-order-activation.ts:863` (`HOE_NON_ROW_CROP`), `:926` (`WEED_TOO_LARGE_FOR_MECHANICAL`); `weedPassTimingOutcome` in `crop-operations.ts:1625`.
- **What the prompt claims:** a row-spacing/canopy mismatch is refused or consequential.
- **What the source does:** non-row crops and oversized weeds are refused at activation, but a narrow canopy/row-spacing mismatch is priced as timing injury rather than refused.
- **Fix:** add an explicit refusal code for a canopy/row-spacing mismatch, or document the injury as the intended consequence.
- **Positive regression:** a weeder on a crop whose canopy closes over the row is refused with a specific code.
- **Negative regression:** a valid row crop still books.
- Re-verified: `src/farmbench/tools/registry-work-order-activation.ts:863` (`HOE_NON_ROW_CROP`), `:911` (`WEED_PRESSURE_BELOW_THRESHOLD`), `:926` (`WEED_TOO_LARGE_FOR_MECHANICAL`); timing injury via `weedPassTimingOutcome` (`src/farmbench/engine/application-constraints.ts:1053`) at `crop-operations.ts:1625` (source-verified).

## WEEDER-04 (Low) — No calibration kind for the weeder

- **Location:** `calibrationKindsForMachine` `src/farmbench/tools/registry/machinery-logistics.ts:67` (no `weeder`).
- **What the prompt claims:** no bogus interval, but depth/tine/tyre settings are checked where exposed.
- **What the source does:** the weeder maps to `[]`; nothing is calibratable and no setting is checked.
- **Fix:** add a `weeder` calibration kind (working depth) with a bounded consequence and a disclosure notice, or document that none exists.
- **Positive regression:** a mis-set depth is disclosed before the acreage is worked.
- **Negative regression:** no fake overdue notice for a new weeder.
- Re-verified: `src/farmbench/tools/registry/machinery-logistics.ts:67-106` maps no `weeder` kind (source-verified).

## WEEDER-05 (Low) — Cold-season wear multiplier is 4, not 2

- **Location:** `COLD_WEAR_MULTIPLIER` `src/farmbench/engine/machinery.ts:181`.
- **Fix:** correct the prompt/docs (or the constant if 2 was intended).
- Re-verified: `src/farmbench/engine/machinery.ts:181` (`COLD_WEAR_MULTIPLIER = 4`) against 0.5 in season at `machinery-system.ts:450` (source-verified).

## [INVALIDATED] WEEDER-06 (Medium) — `resaleValueAtCondition` ignores engine hours

[INVALIDATED] Reason: no sale outlet prices from `resaleValueAtCondition` alone - `sell_machine` uses `machineSaleQuoteCents` (`src/farmbench/tools/registry/machinery.ts:1495-1497`) which returns `realisticResaleValueCents` (`src/farmbench/engine/machinery.ts:1773-1778`), and that includes hours/age; `resaleValueAtCondition` is only the condition component inside it (`machinery.ts:565-579`). The proposed fix is already implemented.

- **Location:** `src/farmbench/engine/machinery.ts:488`.
- **What the prompt claims:** resale prices from persisted condition and hours.
- **What the source does:** condition only; auction (`:1822`) and `realisticResaleValueCents` (`:565`) include hours.
- **Fix:** price private sale via `realisticResaleValueCents`.
- **Positive regression:** high-hours weeder quotes lower at equal condition.
- **Negative regression:** leased machine still quotes 0.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| WEED-01 | Confirmed - cultivation still does not move chemical resistance |
| HOE-01 | Confirmed - canopy/row-spacing mismatch is injury, not a refusal |
| WEEDER-04 | Confirmed - no weeder calibration kind |
| WEEDER-05 | Confirmed - cold wear multiplier is 4 (8x warm) |
| WEEDER-06 | Invalidated - private sale already prices through the hours-aware `realisticResaleValueCents` |
| New | 0 |

Confirmed 4 / corrected 0 / invalidated 1 / new 0. All dispositions are source-verified; runtime was not re-probed.
