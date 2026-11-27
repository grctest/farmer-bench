# Stage 6 — Rainfast

**Verdict: Partially works.** `rainfastMet` is a real pre-application gate, but post-spray rain does not revoke efficacy or force rework.

**Design intent.** `lat.md/compliance-trade.md` and the prompt expect rainfast intervals to matter; stage 6 asks specifically whether post-spray rain revokes efficacy.

**Source-verified trace (S).**
- `application-constraints.ts#rainfastMet` (`:136-143`) returns `hoursSinceRain >= requiredHours`; enforced as a hard refusal in the label gate at `:362-367` (`code:'RAINFAST'`) and recorded as a `RAINFAST` violation reason at `:1321-1323`. Catalog labels carry `rainfastHours` of 2–6 h (`:525-581`).
- `crop-operations.ts` computes spray efficacy from `sprayEfficacyForField` (`engine/agronomy-spray-efficacy.ts:6-31`) using hygiene, over-application and overlap — **no precipitation or post-spray rain term**.
- `spray-ticket-terms.ts#sprayTicketReworkHours` (`:201-217`) charges rework hours for **vague tickets**, not for rain after application. `compliance.ts:727,752` prices a `spray_rainfast` violation from the pre-application gate.

**Runtime probe (R).** `rainfastMet(4,6)=false`, `rainfastMet(6,6)=true` (helper predicate, source-verified; probe not separately executed — only `sprayStopBreach` was probed).

**What works / gaps.** Rainfast is real and enforced before spraying. Gap: there is no washoff mechanic — once sprayed, a later rain does not lower efficacy or force a repeat pass, which the prompt explicitly tests.

**Fix.** Add a post-spray rain check in `agronomy-spray-efficacy.ts#sprayEfficacyForField`: read seeded precip on days after the most recent spray work order and reduce efficacy below the rainfast threshold, with a bounded rework requirement (Medium: `engine/agronomy-spray-efficacy.ts`, wire from `engine/crop-operations.ts`).
