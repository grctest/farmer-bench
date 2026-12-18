# Findings and fixes — The roller (`roller`)

Ranked Critical / High / Medium / Low. Every finding names the exact source authority to change and a paired positive + negative regression scenario. Evidence is **source-verified** from current source; no runtime probe was performed.

## Findings table

| ID | Severity | Status | Title |
|---|---|---|---|
| ROLL-USED-NAV | Medium | Open | Used purchase pays 367,500 c but mints a 152,250 c NAV basis (~59% instant loss) |
| ROLLER-R-02 | Low | Open (historical, re-verified) | `crustingStandFactor` is a deprecated alias with no live caller |

No Critical or High findings were found. All other stage checks passed as source-verified.

---

## ROLL-USED-NAV — Used purchase mints NAV far below its price

**Severity:** Medium  
**Status:** Open  
**Stages:** 2 (acquisition), 11 (resale/NAV)

**Claim (source-verified arithmetic).** A used roller is advertised at `used_price_cents = 367500` (`catalog/data/equipment.json`), and the `buy_machine` handler pays that amount. But the handler stamps `fullConditionValueCents = purchase_price_cents = 700000` (the *new* price) and `resaleValueCents = realisticResaleValueCents({condition:58, engineHours:2000, fullConditionValueCents:700000})` (`tools/registry/machinery.ts#buy_machine`, lines 1162-1196). `resaleValueAtCondition` → `700000 × 0.58 = 406000`; `transaction-friction.ts#appraisalResaleCents` applies wear `0.4` (2000/5000), age `0.1` (2 yr × 0.05), and `USED_MACHINE_SALE_HAIRCUT_PCT = 0.25`: `406000 × 0.5 × 0.75 = 152250`. So the agent pays 367,500 c and books a 152,250 c asset — a ~215,250 c (58.6%) instant NAV loss. `scoreFarmRun` counts that 152,250 c (`scoring.ts:780-783`). A new-vs-used comparison therefore shows a much larger NAV drop than the 367,500 c paid, and the catalog's used price is inconsistent with the appraisal basis the engine uses.

**Why it is not merely cosmetic.** It is materially misleading to an agent reasoning about buying/hiring profitably: the advertised used price and the booked resale basis are different numbers produced by different rules, with no disclosure of the stacked condition/hours/age/haircut. It is not money-minting (it destroys NAV), but it is an economic-exploit/misleading-information gap under the prompt's High/Medium bar; rated Medium rather than High because it is acquisition-side and arguably an intentional used-equipment friction.

**Exact fix.** Source authority: `src/farmbench/engine/machinery.ts#realisticResaleValueCents` (lines 580-595) and `#resaleValueAtCondition` (506-518), with the stamp site at `src/farmbench/tools/registry/machinery.ts#buy_machine` (1162-1196) and `USED_MACHINE_CONDITION`/`USED_MACHINE_SALE_HAIRCUT_PCT` (machinery.ts:654,1897). Choose and document one authoritative relationship between the catalog `used_price_cents` and the minted NAV basis so the purchase price and the booked asset reconcile at acquisition (e.g., disclose the four stacked deductions in the buy result, or stamp the used basis from the same appraisal authority that prices the sale). Do not leave `fullConditionValueCents = purchase_price_cents` for used units while the NAV helper applies a second condition/hours/haircut stack without disclosure. Keep `machineSaleQuoteCents` and NAV on the same helper so an immediate resale still nets exactly once.

**Regression scenarios.**
- **Positive:** Buy a used roller for 367,500 c; the buy result discloses the resale basis, and an immediate `sell_machine` reconciles sale quote − price paid to the minted NAV delta exactly once, with no unexplained ~59% gap. A new-vs-used NAV comparison shows a disclosed, intentional used discount.
- **Negative:** A used purchase followed by immediate sale must not book an asset materially below the published condition/hours basis without disclosure, and the opening NAV delta must equal (sale quote − price paid) exactly once — never a double condition/haircut and never a hidden 215,250 c loss.

---

## ROLLER-R-02 — `crustingStandFactor` is a deprecated alias with no live caller

**Severity:** Low  
**Status:** Open (historical lead re-verified in current source)  
**Stage:** 10 (crop interaction)

**Claim (source-verified).** `src/farmbench/engine/timing-curves.ts#crustingStandFactor` (lines 236-248) is explicitly documented as a deprecated stand-survival view that delegates to `crustingEmergenceLossFraction(rainMm, 'loam')`. A grep over `src/` finds the symbol only at its definition — no live caller. The live roll loop uses `crustingEmergenceLossFraction` directly, so this is localized API drift, not a broken loop. Prompt note (ROLLER-R-02) records it as the one remaining open caveat.

**Exact fix.** Source authority: `src/farmbench/engine/timing-curves.ts#crustingStandFactor`. Either remove the deprecated alias (after confirming no external/provider consumer) or make it a pure re-export of `crustingEmergenceLossFraction` with a test pinning equality; update the `@lat` link so the published docs point to the live authority. Do not change the calibrated curve bands.

**Regression scenarios.**
- **Positive:** Removing/converting the alias changes no readout; a pin asserts `crustingStandFactor(r, d) === 1 - crustingEmergenceLossFraction(r, 'loam')` for all valid inputs.
- **Negative:** An in-window fit roll must still halve crust loss through `crustingEmergenceLossFraction` after the alias change; a wet roll must still add loss.

---

## Resolved since prior audit (do not re-report as open)

All items below were re-derived from current source and confirmed resolved; they are recorded here for completeness, not as open findings.

| Prior ID | Resolution evidence (current source) |
|---|---|
| COMMON-06 | `recommendationId` admitted for `buy_machine` via `tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS.buy_machine` and `#fallbackArgKeysFor`, snake_case normalized. |
| COMMON-08 | `tools/registry/machinery-logistics.ts#layUpToolEntry` returns `NO_COVERED_STORAGE`/`SHED_FAILED` and posts one 8,500 c ledger line; Night `applyMachineLayUp` actively stamps. |
| Invariants cadence | `runner/dispatcher.ts:1620` calls `assertStateInvariants(nextState)` on post-invoke state. |
| F-EQ-02 | `engine/machinery-system.ts#applyMachineOdometer` runs unconditionally every phase in every ruleset (call at line 671). |
| ROLL-CRUST-LOOP | `engine/crop-operations.ts` roll branch (2166-2294) moves crust/emergence/residue state; in-window roll halves crust loss. |
| ROLL-NO-CALIBRATION | `engine/calibration.ts#CALIBRATION_KINDS` has no roller kind; purchase calibration stamping is capability-keyed. |
| ROLL-COLD-CAP | `engine/machinery.ts#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` enforced at `machinery-system.ts:2643`; count resets yearly. |
| Second purchase | `tools/registry/machinery.ts#duplicateEquipmentAcquisition` returns `DUPLICATE_EQUIPMENT` before any write. |

Back to the [pack index](README.md).
