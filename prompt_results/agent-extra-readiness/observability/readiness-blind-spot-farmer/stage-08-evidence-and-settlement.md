# Stage 8 — Evidence and settlement

**Claim under test:** does a fixed-seed 365-day year produce observable evidence that readiness drives correct chores, or is the mechanic cosmetic?

**Source-verified.** The season plumbing is live: `src/farmbench/engine/tick.ts#runTick` runs the canonical order; `src/farmbench/engine/care.ts#careStatus` participates in observation and `lat.md/community-welfare.md#Animal care` says care ledgers feed welfare scoring and livestock health. Settlement therefore responds to care state.

**Runtime-probed (limited).** A fixed-seed (`seed: '1'`) direct observation of the canonical opening showed `readiness.herdCare` populated with two due reasons and no due day/tool. I did **not** run a 365-day `farmbench run --driver scripted_farm_year --seed 1` (bun unavailable in this environment), so I make **no claim** about end-of-year care outcomes or profitability. The evidence here is one day plus the call graph.

**Cosmetic-vs-live judgement.** The mechanic is not purely cosmetic: `careStatus` penalties change health and the reasons change as records are written. But for the *agentic readiness lens* it is effectively advisory: the published slice lacks the two fields that would turn "a chore is due" into "this chore, due this day, via this tool". A text-only agent that trusts `readiness` alone cannot schedule work.

**Verdict:** mechanic live in state, readiness cosmetic for decision-making. Findings F1–F5.
