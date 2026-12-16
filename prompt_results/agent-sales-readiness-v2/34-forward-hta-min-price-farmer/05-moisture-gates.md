# Stage 5 — Moisture gates

Question: does a moisture-failing delivery get rejected or repriced at the gate?

## What works

- **source-verified** A lot wetter than the elevator severe gate is skipped entirely (no delivery), while a lot wetter than the contract `maxMoisturePct` is counted as `moistureRejectedQuantity` and excused from the seller shortfall (`marketing-contracts.ts:1180-1215`).
- **source-verified** Wet but acceptable lots are settled on a paid quantity using `elevatorScaleShrink` (shrink per moisture point from the grain-handling catalog) plus a drying fee (`marketing-contracts.ts:1216-1250`), so the gate reprices rather than just labels.
- **source-verified** The contract moisture ceiling is validated at signing (0..100, `marketing-contracts.ts:448-456`) and persisted.

## What is broken

- **source-verified** Severe-moisture lots are simply `continue`d: they are neither excused nor counted as rejected, so they become an unexcused shortfall and trigger the buyback penalty. The agent gets no explicit notice that the lot was refused for safety.
- **source-verified** `maxMoisturePct` is only enforceable if the buyer tool passes it; a contract with no spec accepts any non-severe moisture.

Fix: report severe-moisture skips in the settlement result and treat them like spec rejections (or name the drying tool).
