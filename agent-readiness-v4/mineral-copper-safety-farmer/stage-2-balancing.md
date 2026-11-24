# Stage 2 — Balancing (v4)

**Intended behavior (lat.md).** Mineral doses should correct flagged deficiencies with measurable recovery and a real biological payoff (`lat.md/livestock-systems.md#Nutrition and growth`).

**Works now.** `order_input` buys priced mineral lots; `manage_livestock action=minerals` consumes the lot, writes `herd.minerals`, clears flags and posts a chain-audit row (`src/farmbench/tools/livestock/registry-livestock-followups.ts:471-651`). `mineralBalancingDose` works down the oldest flag at Night with a `MINERAL_BALANCED` notice (`src/farmbench/engine/livestock-nutrition.ts:100-132,166-242`; `livestock-tick.ts:190-212`). Crucially, deficiency now has consequences: `deficiencySeverity` feeds health and mortality at night (`src/farmbench/engine/livestock-tick.ts:942-944,1013,1033`), closing v3's MC-01 mechanism (source-verified; the 20-day A/B was **not re-probed**).

**Broken / missing.** The dose's gain is not surfaced as a spend-vs-gain readout in `mineralsFollowup` (MC-02), and `deficiencyFlags`/`clearDeficiencies` are still absent from the published schema (MC-07). The flags are caller-invented rather than derived from diet/herd truth.

**Exact fixes.** Add the gain readout, publish the two schema keys, and add an `assess_herd_minerals` tool that derives flags from the ration.
