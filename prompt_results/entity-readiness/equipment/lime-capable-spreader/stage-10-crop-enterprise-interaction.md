# Stage 10: Interaction with the crop enterprise

Verdict: **Partial**, with findings **LIME-HOPPER-CAP** and **LIME-INVENTORY-OVERSOLD**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| pH mutation | `src/farmbench/engine/soil.ts#applyLime` (`soil.ts:719-731`): `shift = min(1, tons/2)`, `ph + (6.8 − ph) × shift`, capped at 8.5; called by `src/farmbench/engine/crop-operations.ts#applyLimeWorkOrder` (`:755-761`). |
| Treated share | `appliedRate = tonsPerAcre × order.acres / field.acres`, so a zone pass cannot correct the whole field (`crop-operations.ts:746-754`). |
| Incorporation | A surface pass books 30% now and stamps `applied_pending_incorporation`; a till pass sets `incorporated` (`crop-operations.ts:776-790`; till branch `:1985-2005`). |
| Lime stamp | `lime.status`, `appliedYearIndex`, `appliedDay`, `spreaderId` persisted on the field (`crop-operations.ts:776-790`). |
| Staleness | `src/farmbench/engine/soil-grading.ts#limeStaleStatus` (`:443`), `#limeStalenessYieldFactor` (`:508`), consumed in `soilGradingQualityFactor` (`:557`) and at harvest (`crop-completion-harvest.ts:711-724`). |
| pH reaches yield | `phQualityFactor` (`soil.ts:737`) used by `agronomy.ts:1973` and `nutrient-demand.ts:760`. |
| Observation | `observe-views.ts:2592` (field lime staleness), `observe-alerts.ts:3225`, `get_field_status` pH/sufficiency. |
| Hopper | `LIME_HOPPER_CAPACITY_KG` 400 is metadata (`hopperLoads`) only; no per-pass cap consumes it (`registry-work-order-lime.ts:22`, `:99-101`). |
| Inventory at booking | `requestedTons > availableTons` → `INSUFFICIENT_INVENTORY` (`registry-work-order-lime.ts:106-116`). |
| Inventory at completion | `applyLimeWorkOrder` consumes lots and throws `TypeError` when the reserved tonnage is short (`crop-operations.ts:741-745`). |
| Reservation | No lime reservation exists on the order or lot; two orders can book against the same on-hand tonnes. |
| Persisted state | `field.soil.ph`, `field.lime`, inventory lot quantities/values. |
| Ledger / NAV | Lime book value moves `fertilizer` debit / `inventory` credit once at completion (`crop-operations.ts:762-779`). |
| Evidence class | source-verified. |

## Assessment

The pH effect is real and durable: it is written to `field.soil.ph`, feeds the agronomy quality path, and survives the tick and year boundary; the lime stamp drives staleness and its yield drag. A zone pass is correctly scaled to the treated share, and surface versus incorporated credit is disclosed and consequential. Spreading above pH 7 is refused; between 6 and 7 it is allowed with a warning (and since the curve targets 6.8, a pass at 6.9 nudges pH down).

Two gaps remain. The 400 kg hopper does not cap a pass, so the "hopper as buffer" claim is not implemented. And lime is not reserved: two accepted orders can consume the same tonnes, and the second completion throws a harness-class error instead of pausing with an actionable code.

## Gaps

- **LIME-HOPPER-CAP** (Medium).
- **LIME-INVENTORY-OVERSOLD** (Medium): reserve tonnes at booking or re-check at dispatch and pause with `INSUFFICIENT_INVENTORY` + `order_input` instead of throwing.
