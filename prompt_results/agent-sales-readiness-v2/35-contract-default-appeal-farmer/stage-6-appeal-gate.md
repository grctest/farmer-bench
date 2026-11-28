# Stage 6 — Appeal gate

Design intent: `compliance-trade#Records and logbooks` requires an appeal to clear markers only with corroborating evidence.

**Status: evidence gate is live; the seeded draw is dead code. (source-verified)**

`appeal_contract_default` (`src/farmbench/tools/registry/market-channels.ts:141`) requires the buyer to be blacklisted (`:157-167`) and calls `appealEvidenceSatisfied` (`engine/marketing-contracts.ts:168-183`) at `:168`. That helper requires a non-empty evidence argument **and** corroborating state — a `buyer_default:` application, a `safety_inspection_done:` application/notice, or a filed force-majeure record with enough zero-trafficability ticks (`:175-182`). Without it, the tool returns `APPEAL_DENIED` with `evidenceTool:'file_force_majeure'` (`:169-179`).

A granted appeal charges 25,000c to cash (`:180-224`), raises standing by +10 (`:225-228`), clears the blacklist (`:229-233`), clears buyer-default markers (`:237-245`), calls `restoreDefaultReputation` (`:285-288`) and emits `APPEAL_GRANTED` (`:269-281`). Caller booleans `filed`, `inspectorSignoff`, `weatherRecord` are ignored and reported (`:203-207`).

**Finding (low, source-verified):** a seeded `draw` is computed with `uniform(...)` (`:188-201`) and returned as `reviewDraw` (`:301`), but `granted = true` is unconditional (`:202`) — dead code that can mislead an agent into thinking appeals are probabilistic. Fix: delete the draw or make it govern a disclosed, bounded review while keeping the evidence gate authoritative.

Live chain: `appeal_contract_default` (`:168`) → `appealEvidenceSatisfied` (`marketing-contracts.ts:168`) → marker/notice state → restore (`:285`).
