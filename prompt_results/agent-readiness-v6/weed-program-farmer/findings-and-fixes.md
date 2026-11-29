# Findings and fixes — weed-program farmer (re-run 2026-11-29)

**Current source HEAD `b170effb`.** `agronomy.ts`, `field-work-resistance.ts`, `soil.ts` and work-order activation were re-opened; every prior finding re-verified in current owner. Regression scenarios **proposed, not executed**. Evidence **source-verified** unless labelled. Persona: seed `--seed 1` (not executed), `standard`, default opening, 365 days.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| M-41-1 | Medium | 4 | `weedCompletionCharges` suppresses a charge when any ledger posting memo contains `(<order.id>)` (`agronomy.ts:420-424`); an unrelated posting with that substring blocks a legitimate pass charge. | src/farmbench/engine/agronomy.ts#weedCompletionCharges:411 | source-verified | Use a dedicated order-id marker (as `guarantee_fee_paid:` does) instead of a memo substring for dedupe. | Each completed weed order posts exactly one charge. | Re-running completion for the same order still posts no second charge. |
| M-41-2 | Medium | 3 | `withRecordedSprayMode` falls back to `effect.productId` as the mode when `productMode` is undefined (`field-work-resistance.ts:42`), so two distinct unlabelled products with the same real mode cannot share a same-mode streak. | src/farmbench/tools/registry/field-work-resistance.ts#withRecordedSprayMode:36; src/farmbench/engine/sprayer-hygiene.ts#productMode:17 | source-verified | Derive mode from the catalog product's mode-of-action field, or reject sprays without a published mode. | Two products with the same mode increment the streak once. | Switching product ids without switching mode cannot reset resistance. |
| E-41-1 | Economic (not verifiable) | 7 | No fixed-seed persona run; committed reference belongs to the scripted driver. | `docs/reference/scripted-year-baseline.json` (committed-artifact) | committed-artifact / source-only | Authorize fixed-seed 365-day persona probe recording seed/ruleset/opening/horizon; compare rotated, mechanical and treadmill NAV. | Resistance-aware weed control yields higher persona NAV than treadmill chemistry. | Seed-1 reference loss is not attributed to this persona. |

## Re-statused prior findings

- **M-41-1 — STILL OPEN (source-verified).** Memo-substring dedupe unchanged at `agronomy.ts:420-424`.
- **M-41-2 — STILL OPEN (source-verified).** Product-id fallback unchanged at `field-work-resistance.ts:42`.
- **L-41-3 — FIXED (re-verified).** Whole-tree search shows a live caller at `tools/registry/observability.ts:427`.

## Now-fixed items
- L-41-3 seedbank projection wired to a status read. **source-verified.**

## Not re-probed
No dispatcher run, `bun test`, check chain, script or live provider was executed; no runtime success or persona profitability claimed.
