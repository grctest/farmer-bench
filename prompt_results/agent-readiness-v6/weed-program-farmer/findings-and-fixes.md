# Findings and fixes — weed-program farmer

**Re-run metadata:** Re-derived from current source at commit `b22a8a34` (2026-11-28). Every prior finding's exact symbol was re-opened; `agronomy.ts`, `field-work-resistance.ts` and `soil.ts` were re-checked. Regression scenarios are **proposed, not executed**. Evidence is **source-verified** unless labelled otherwise. Persona params: seed `--seed 1` (not executed), `standard` rulesetId, default opening, 365-day horizon.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| M-41-1 | Medium | 4 | `weedCompletionCharges` suppresses a charge when any ledger posting memo contains `(<order.id>)` (`agronomy.ts:420-424`); an unrelated posting with that substring blocks a legitimate pass charge. The tool/chemistry resolution at `:429-435` is a separate improvement. | src/farmbench/engine/agronomy.ts#weedCompletionCharges:412 | source-verified | Use a dedicated marker id (as `guarantee_fee_paid:` does) instead of a memo substring for dedupe. | Each completed weed order posts exactly one charge. | Re-running completion for the same order still posts no second charge. |
| M-41-2 | Medium | 3 | `withRecordedSprayMode` falls back to `effect.productId` as the mode when `productMode` is undefined (`field-work-resistance.ts:42`), so two distinct unlabelled products with the same real mode cannot share a same-mode streak. | src/farmbench/tools/registry/field-work-resistance.ts#withRecordedSprayMode:36; src/farmbench/engine/sprayer-hygiene.ts#PRODUCT_MODE:17 | source-verified | Derive mode from the catalog product's mode-of-action field, or reject sprays without a published mode. | Two products with the same mode increment the streak once. | Switching product ids without switching mode cannot reset resistance. |
| E-41-1 | Economic (not verifiable) | 7 | No fixed-seed persona run; the published reference belongs to the scripted driver. | committed-artifact / source-only | committed-artifact | Authorize a fixed-seed 365-day persona probe recording `seed`, `rulesetId`, opening scenario and horizon; compare rotated/mechanical/treadmill NAV. | Resistance-aware weed control yields higher persona NAV than treadmill chemistry. | Seed-1 reference loss is not attributed to this persona. |

## Re-statused prior findings

- **M-41-1 — STILL OPEN (source-verified).** Memo-substring dedupe unchanged at `agronomy.ts:420-424`.
- **M-41-2 — STILL OPEN (source-verified).** Product-id fallback unchanged at `field-work-resistance.ts:42`.
- **L-41-3 — FIXED (re-verified).** `projectWeedSeedbank` now called from `tools/registry/observability.ts:427`; whole-tree grep confirms a live caller.

## Now-fixed items (resolved since earlier audits, re-verified current)

- L-41-3 — seedbank projection wired to a status read. **source-verified.**
