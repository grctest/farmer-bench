# Stage 3: Acceptance helper

Does `processorDeliveryAcceptance` have a live caller, or is the advertised helper unwired?

## Design intent

lat.md/compliance-trade#Food safety and lat.md/livestock: welfare/weight acceptance at processing.

## Source-verified evidence

- `processorDeliveryAcceptance` (`src/farmbench/engine/livestock-processing.ts:738-783`) has live callers at `markets.ts:1294-1317` and `registry-livestock-depth.ts:30,563` — it is **not** dead; rejection returns `DELIVERY_REJECTED` with reasons.
- A different, similarly named `processorDeliveryAccepted` (`src/farmbench/engine/livestock-depth.ts:393`) is re-exported by `src/farmbench/engine/livestock.ts:723` but has no caller; `src/farmbench/engine/livestock-tick.ts:2-5` documents it as intentional dead code.

## Verdict

WORKS for the cited helper; a duplicate near-namesake is dead code.

## Finding (LOW)

`processorDeliveryAccepted` in `engine/livestock-depth.ts:393` is a dead duplicate kept only via a barrel re-export.

**Evidence:** engine/livestock-tick.ts:2-5; engine/livestock.ts:723

**Fix:** Remove the dead helper and its barrel re-export, or rename it to make its superseded status explicit in the provider API.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
