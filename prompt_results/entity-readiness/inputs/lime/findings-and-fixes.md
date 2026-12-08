# Findings and fixes: `lime`

Counts: **Critical 0 · High 1 · Medium 2 · Low 4**.
All findings are source-verified. Runtime behaviour is **not re-probed**.

---

## L-1 (High) Open lime orders do not reserve ton inventory; double-booking crashes completion

- **Evidence class:** source-verified.
- **Where:** `createLimeWorkOrder` sums delivered tons and compares to the request without subtracting open orders ([[../../../src/farmbench/tools/registry-work-order-lime.ts]]:100-109); `applyLimeWorkOrder` throws a `TypeError` when the request exceeds remaining inventory ([[../../../src/farmbench/engine/crop-operations.ts]]:689-693). The fertilizer path does reserve ([[../../../src/farmbench/tools/registry-work-orders.ts]]:1603-1629).
- **Why it matters:** two lime orders can both book against the same tons; the second completion throws, which is a harness-crash/state-corruption path (the rubric's Critical class, ranked High here because no probe confirmed the throw is uncaught).
- **Exact fix:** subtract `acres × tonsPerAcre` of every open `lime_soil` order from `availableTons`, mirroring `reservedQuantityLb` in the fertilizer handler; and convert the completion overdraw into a non-destructive rejection rather than a throw.
- **Positive regression:** two 5 t orders against 6 t of lime → the second is refused with `INSUFFICIENT_INVENTORY` and the reserved/available split.
- **Negative regression:** a single 5 t order against 6 t → accepted and completes, consuming 5 t.
- **Re-verified:** `registry-work-order-lime.ts:100-109`; `crop-operations.ts:689-693`; fertilizer reservation `registry-work-orders.ts:1603-1629` (source-verified). Severity kept High: a guaranteed completion throw, potentially Critical if the scheduler does not catch it (runtime not re-probed).

## L-2 (Medium) No lime pH response lag

- **Evidence class:** source-verified.
- **Where:** `applyLime` mutates pH synchronously ([[../../../src/farmbench/engine/soil.ts]]:719-731) at completion ([[../../../src/farmbench/engine/crop-operations.ts]]:700-709).
- **Why it matters:** the documented lag premise is not met; an agent sees the full pH change in the same tick. The only deferral is the surface-incorporation split (30% now, a bounded 0.2 shift on tillage).
- **Exact fix:** either document that lime is intentionally immediate, or persist a lime reaction window and apply the pH shift over it (with `expectedPhDelta` reporting the schedule).
- **Positive regression:** a surface lime pass reports a staged pH schedule and the pH reaches the target only after the window.
- **Negative regression:** an incorporated pass still reaches the same final pH.
- **Re-verified:** `soil.ts:719-731`; `crop-operations.ts:700-709,1838-1876` (source-verified).

## L-6 (Medium) Economics not evidenced

- **Evidence class:** source-verified (absence).
- **Where:** provisional pH response (soil.ts:715-718); no committed lime payback benchmark.
- **Why it matters:** lime profitability cannot be established from source and one seed would not establish it.
- **Exact fix:** add a committed fixed-seed lime payback benchmark or mark the entity non-evaluable economically.
- **Positive regression:** committed report reproduces net return for seed 42.
- **Negative regression:** an unlimed control returns less by the documented margin.
- **Re-verified:** `soil.ts:715-731`; no lime payback benchmark exists in the tree (source-verified absence).

## L-3 (Low) Stale "only soil amendment" premise and unresolved ton conversion

- **Evidence class:** source-verified.
- **Where:** [[../../../src/farmbench/catalog/data/products/soil_amendment.json]]:5-60 lists five products; the lime note at line 15 says the ton conversion is unresolved.
- **Why it matters:** the audit premise and a unit assumption are unstated.
- **Exact fix:** resolve the ton conversion in the catalog note and correct the docs' "only soil amendment" claim.
- **Positive regression:** a 1 t order delivers 1,000 kg-equivalent consistently across pricing and application.
- **Negative regression:** a non-ton lime product is refused.
- **Re-verified:** `catalog/data/products/soil_amendment.json:5-60` (five products; lime note at `:15`) (source-verified).

## L-4 (Low) Lime is a catalog soil amendment but not an engine amendment id

- **Evidence class:** source-verified.
- **Where:** `AMENDMENT_PROFILES` contains compost, biochar, mycorrhizal inoculant and seed treatment but **not** lime ([[../../../src/farmbench/engine/soil-amendments.ts]]:28-65); `isAmendmentId('lime')` is false, so `apply_soil_amendment` rejects lime and `get_amendment_status` cannot report it ([[../../../src/farmbench/tools/registry/soil-amendments.ts]]:31-33, 56-73).
- **Why it matters:** two taxonomies disagree; an agent following the catalog category will pick a tool that refuses lime.
- **Exact fix:** either add a lime profile (and route it to the ton-based work order) or document that lime is intentionally excluded from the amendment tool.
- **Positive regression:** catalog category `soil_amendment` + `lime` names `apply_lime` as the enabling tool.
- **Negative regression:** compost still applies through `apply_soil_amendment`.
- **Re-verified:** `soil-amendments.ts:28-79` (`AMENDMENT_PROFILES` has no lime; `isAmendmentId` is an own-key test) (source-verified).

## L-5 (Low) Lime spreader kit is a hard prerequisite

- **Evidence class:** source-verified.
- **Where:** the handler requires an owned spreader with `fertilize` capability and `lime_spreader_kit` ([[../../../src/farmbench/tools/registry-work-order-lime.ts]]:142-165).
- **Why it matters:** extra capital step before any lime; it is disclosed with `enablingTool`, so it is friction, not hidden state.
- **Exact fix:** none required; optionally surface the kit cost in the refusal.
- **Positive regression:** without the kit → `LIME_SPREADER_REQUIRED` naming `configure_machine`.
- **Negative regression:** with the kit → order accepted.
- **Re-verified:** `registry-work-order-lime.ts:142-165` (source-verified).

## L-7 (Low) Whole-ton purchase granularity

- **Evidence class:** source-verified.
- **Where:** `order_input` requires a positive safe-integer quantity ([[../../../src/farmbench/engine/input-market.ts]]:616-622) while lime application can be fractional (`rate × acres`).
- **Why it matters:** an agent must over-buy to cover a fractional requirement.
- **Exact fix:** allow fractional quantities for `t`-unit products, or round the work-order requirement up to whole tons and disclose it.
- **Positive regression:** 60.75 t needed → exactly 61 t is ordered and the remainder is reported.
- **Negative regression:** lb-priced fertilizer still requires integer quantities.
- **Re-verified:** `input-market.ts:616-622` (source-verified).

## New findings (enhancement pass)

## NEW-01 (Medium) Lime lowers pH between 6.8 and 7.0 even though the ceiling gate allows it
- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/soil.ts:719-731` (`ph: soil.ph + (6.8 - soil.ph) * shift`); gate `src/farmbench/tools/registry-work-order-lime.ts:166-172` (`ph >= LIME_PH_CEILING` with `LIME_PH_CEILING = 7` at `:22`, target `LIME_VRA_TARGET_PH = 6.8` at `:23`); same inversion in the zone path `src/farmbench/engine/spatial-nutrients-spray-health.ts:1142`.
- **Why it matters:** `applyLime` always moves pH toward 6.8. For any field with 6.8 < pH < 7 the delta is negative, so a paid lime application acidifies the soil (up to −0.2 pH at 2 t/ac). The gate only blocks at pH ≥ 7, so it permits exactly the range where the mechanic runs backwards. `expectedPhDelta` (`registry-work-order-lime.ts:201-204`) would display a negative number, but nothing rejects the order.
- **Exact fix:** clamp the delta to non-negative (`Math.max(soil.ph, newPh)`), or close the agronomic window at `LIME_VRA_TARGET_PH` (6.8) instead of 7; apply the same guard to the VRA zone path.
- **Positive regression:** pH 6.9 → lime order yields pH 6.9 (no change) or is refused with `LIME_AGRONOMIC_WINDOW_CLOSED`; pH 5.5 still rises to 6.8.
- **Negative regression:** pH 6.5 → 2 t/ac still raises pH toward 6.8 and the quality factor stays 1.

## Enhancement pass summary

- L-1: Confirmed, High kept (Critical only if the completion throw is uncaught; runtime not re-probed).
- L-2: Confirmed, Medium kept.
- L-6: Confirmed, Medium kept.
- L-3, L-4, L-5, L-7: Confirmed, Low kept.
- NEW-01: New Medium (pH inversion in [6.8, 7)).
- Counts: confirmed 7, corrected 0, invalidated 0, new 1.
