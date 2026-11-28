# Stage 3 — Acceptance helper

**Works (source-verified) — suspected dead seam RESOLVED.** `processorDeliveryAcceptance` (`src/farmbench/engine/livestock-processing.ts:738`) is **not** dead code. It has two live callers:

- `src/farmbench/tools/registry/markets.ts:1294` in `send_to_processing`, where a `false` result returns `DELIVERY_REJECTED` with `reasons`, `welfareScore` and `avgWeightKg` (`:1304-1318`).
- `src/farmbench/tools/livestock/registry-livestock-depth.ts:563` in the depth/queue helper.

The helper checks head count, weight bounds, welfare score and slot day against the current day, so welfare and slot gating genuinely bind. The separate, similarly named `processorDeliveryAccepted` (`engine/livestock-depth.ts:393`) is the dead duplicate (finding F-03) — do not confuse the two.

**Broken / missing.** Only the duplicate name noted above; the advertised helper named in the prompt (`processorDeliveryAcceptance`) is wired.

**Fix.** Remove the dead `processorDeliveryAccepted` duplicate and its barrel re-export (`engine/livestock.ts:719`), leaving the live `processorDeliveryAcceptance` as the single authority.

Grounding: `lat.md/livestock.md`, `lat.md/compliance-trade.md`, `lat.md/tool-plumbing.md`.
