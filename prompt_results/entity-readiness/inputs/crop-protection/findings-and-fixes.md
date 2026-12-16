# Findings and fixes - crop protection SKUs

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| PRO-1 | High | `rate_l_ac` bypasses the label max-rate block; `LABEL_RATE_EXCEEDED` is unregistered. | Normalize all rate spellings before the block in `createSprayWorkOrder`; register the code. | Positive: an over-rate call is refused. Negative: a legal rate is unchanged. |
| PRO-2 | Medium | `INCOMPLETE_TICKET` is unregistered. | Register it in `tool-codes.ts`. | Positive: a partial ticket is a domain rejection. Negative: a complete ticket unchanged. |
| PRO-3 | Medium | Annual maximum rate per product is never enforced. | Track season-to-date litres per field/product and enforce the label annual cap. | Positive: a second over-cap pass is refused. Negative: a legal second pass runs. |
| PRO-5 | Low | Economics not evidenced. | Add a spray-vs-no-spray lens. | Positive: spraying pays under pressure. Negative: it does not at zero pressure. |
| PRO-6 | Low | Expiry is caller-overridable. | Derive expiry from the stored product record only. | Positive: an expired product is refused. Negative: a fresh one is accepted. |

## Not re-reported (resolved in current source)
Live handlers are `applySprayWorkOrder`, `createSprayWorkOrder` and `resistanceFactorAfterSpray` (single-sourced); spray residues survive settlement and inventory is debited.
