# Livestock and environment invariants

Domain validators exist and are wired into the hub; no silent acceptance found in this area by source inspection.

- **S** `src/farmbench/engine/state/invariants-livestock.ts`, `invariants-advanced-systems.ts`, `invariants-waste.ts`, `manure-invariants.ts` and `invariants-extra.ts` are imported by `src/farmbench/engine/state/invariants.ts#assertStateInvariants` and check housing caps, herd reserves/health, apiary condition, genetics caps, waste/manure storage and record bounds.
- **S** `lat.md/livestock-systems.md`, `lat.md/environmental-systems.md` and `lat.md/compliance-trade.md` describe the same limits; no rule was loosened during this audit.
- **R** no targeted livestock/environment injection was run in this pass; this area is source-verified only and is not claimed as runtime-probed.
- **Note** quality clamps and crop shrink quantization remain in their owning modules (not the hub), consistent with `lat.md/invariants.md#Livestock and community`.

Verdict: no finding raised; domain validators are reachable through the hub.
