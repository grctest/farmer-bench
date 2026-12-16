# Stage 6 — Force majeure

Question: does `claim_force_majeure` reject a claim without evidence and grant relief with it?

## What works

- **source-verified** `claim_force_majeure` (`advanced-systems.ts:1902`) requires an open contract, derives evidence from state (filed force-majeure record + `SAFETY_INSPECTION_DONE` notice/application or `zeroTicks >= windowTicks`), ignores caller `filed`/`inspectorSignoff`/`weatherRecord` booleans (echoed in `ignoredArgs`), and returns `CLAIM_DENIED` with the status and detail when the gate fails (`:1920-1970`).
- **source-verified** The filing tool derives tick counts from non-trafficable field state (`zeroTicks = non-trafficable fields × 4`, `windowTicks: 4`) and ignores caller tick args (`src/farmbench/tools/registry/compliance.ts:875-915`), so the weather evidence is not caller-fabricated.
- **source-verified** On grant it marks the contract relieved and emits a persisted relief notice (`advanced-systems.ts:1970-2005`), and `settleDueForwardContracts` later posts a reconciliation for relieved contracts (`marketing-contracts.ts:1030-1070`).

## What is broken

- **source-verified** The gate is an OR: an inspector sign-off alone grants relief without any weather ticks. That may be intended (act of god), but it means the "weather record" branch is not required.
- **source-verified** Relief is applied to the whole contract regardless of the remaining quantity; there is no partial relief.

No caller-evidence bypass found.
