# Stage 7 — Profit

**Gate verdict: not verifiable.**

Run parameters: no run executed; ruleset single mode `realism_v1`; opening `standard`; horizon 365 days.

| Trace element | Evidence | Class |
|---|---|---|
| NAV scoring | `scoreFarmRun` (`src/farmbench/engine/scoring.ts:1033`) scores opening vs terminal and returns both holding and forced bases; `computeNav` (`:782`) | source-verified |
| Bankruptcy gate | `bankruptcyReason` is the single terminal authority (`lat.md/finance.md#Obligations, tax, and bankruptcy`; `scoring.ts`) | source-verified |
| Reference economics | `README.md:3`: the scripted reference is unprofitable on seeds 1–3 (−23,045,970 / −27,508,202 / −16,597,981 cents) | committed-artifact |
| Moisture-persona margin | No fixed-seed moisture-managed season exists in `prompt_results/` or `docs/reference/`; the reference driver is a mixed crop-and-layer script, not this persona | historical |
| Repeatability | Second wet/dry cycle not executed; source paths are deterministic by seed/stream, but dispatcher reachability of a full season is not proven | historical |
| Invariants | `assertStateInvariants` (`engine/state/invariants.ts:118`) guards ledger balance and state shape; not exercised at runtime here | source-verified |

## Assessment

- **Technical support:** the moisture loop can be traced end to end (stages 1–6), so a moisture-managed harvest is *supported* in source. Recovery seams (V31-06, V31-07) and the provider-schema gap (V31-04) keep it from being fully functional.
- **Economic viability:** not established. The only committed economics are unprofitable reference runs that do not implement moisture discipline; no evidence proves or disproves that drying/aeration/shatter avoidance pays at any fixed seed. A fixed-seed probe with an authorized operator would be required.
- The 365-day year *does* price wet handling: wet-bin spoilage, mycotoxin sample grading, silo-heating loss, elevator shrink and drying fees all reduce cash or NAV (stages 3–6). Whether the reward exceeds fuel and fan cost is unmeasured.
