# Stage 6 — Rainfast

**Verdict: partially works.** `rainfastMet` is a real pre-application gate, but post-spray rain does not revoke efficacy or force rework. **[source-verified]**

**Design intent.** `lat.md/compliance-trade.md` and the prompt expect rainfast intervals to matter; stage 6 asks specifically whether post-spray rain revokes efficacy.

**Current source trace.**
- `application-constraints.ts#rainfastMet` (136-143) returns `hoursSinceRain >= requiredHours`; enforced as a hard refusal in the label gate (~362) with `code:'RAINFAST'` and recorded as a `RAINFAST` violation reason (~1321). Catalog labels carry `rainfastHours` of 2–6 h.
- `agronomy-spray-efficacy.ts#sprayEfficacyForField` (6-31) uses hygiene, over-application and overlap — there is no precipitation or post-spray-rain term.
- `spray-ticket-terms.ts#sprayTicketReworkHours` (201-217) charges rework hours for **vague tickets**, not rain after application. `compliance.ts` prices a `spray_rainfast` violation from the pre-application gate.

**Runtime probe.** `rainfastMet(4,6)=false`, `rainfastMet(6,6)=true`. **[runtime-probed]**

**What works / gaps.** Rainfast is real and enforced before spraying. Gap: no washoff mechanic — once sprayed, later rain does not lower efficacy or force a repeat pass, which the prompt explicitly tests. **[source-verified]**

**Fix (Medium).** Read seeded precipitation after the last spray in `sprayEfficacyForField` and reduce efficacy below the label's rainfast window, with a bounded rework requirement.
