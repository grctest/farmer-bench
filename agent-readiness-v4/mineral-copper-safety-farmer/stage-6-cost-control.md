# Stage 6 — Cost control (v4)

**Intended behavior (lat.md).** Mineral spend should be weighable against condition and survival gains (`lat.md/finance.md`, `lat.md/livestock-systems.md`).

**Works now.** Lots carry real purchase cost, doses consume lot value, and copper toxicity posts a vet bill (`src/farmbench/tools/livestock/registry-livestock-followups.ts:601-625`). Deficiency now carries a real cost when left untreated (`src/farmbench/engine/livestock-tick.ts:1013,1033`), so a spend decision has an economic counterpart.

**Broken / missing.** `mineralsFollowup` still returns no spend-vs-gain readout (MC-02), so an agent cannot see whether a dose paid off; the benefit is only visible indirectly through health/mortality over many ticks. The 20-day A/B was not re-run in v4, so the sign of the NAV difference is unverified against current code. `deficiencyFlags`/`clearDeficiencies` remain unpublished schema keys (MC-07).

**Exact fixes.** Add a `spendCents`, `healthGain`, `avoidedMortality` summary to the dose result and re-run the A/B as a gate; publish the two schema keys.
