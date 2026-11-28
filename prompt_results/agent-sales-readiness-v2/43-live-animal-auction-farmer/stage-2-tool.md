# Stage 2 — Tool

**Works (source-verified + runtime-probed).** `manageLivestockDepth` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:163`) is called by `manageLivestock` at `tools/livestock/registry-livestock.ts:291`, so `manage_livestock action:auction` is dispatcher-reachable. At seed 1 the call with `{"action":"auction","herdId":"H-001","headCount":1,"reserveCentsPerHead":999999999,"commissionBps":0,"shrinkPct":0}` returned `OK` with `ignoredArgs:["reserveCentsPerHead","commissionBps","shrinkPct"]`: caller-supplied price/reserve/fee marks are rejected and the engine-derived schedule is used.

**Broken / missing.** No tool-wiring defect. The earlier suspicion that auction is unreachable is **resolved** by the caller chain and runtime probe.

**Fix.** None.

Grounding: `lat.md/tool-domains.md`, `lat.md/livestock.md`, `lat.md/agent-readiness.md`.
