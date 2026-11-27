# Stage 7 — Dominance-seed probe

Publish with the default `dominanceSeeds = 2`; does V7's minimum of 4 block it?

**Source-verified [S].** `src/farmbench/season/reports.ts#collectSeasonEvidence:275` declares `dominanceSeeds = 2` and calls `collectDominanceEvidence(dominanceSeeds)` at `:279`. `src/farmbench/validity/gates.ts#evaluateDominance:459-469` requires `dominance.strategies >= 4 && dominance.seeds >= 4 && !obviousRiskFreeDominant`. `collectDominanceEvidence` (`exploits.ts:830-882`) reports `seeds` verbatim and requires an explicit count ≥1; its own default is 4 (`:830`), but the season report overrides it with 2.

**Runtime probe [R]:** `collectDominanceEvidence(2)` → `{strategies:23, seeds:2, obviousRiskFreeDominant:false}`; `collectDominanceEvidence(4)` → `seeds:4`. Feeding the 2-seed result into V7 would fail on `seeds >= 4`.

**What is broken [S].** Because `collectSeasonEvidence` has no production caller (stage 4), the 2-seed default never even reaches a gate — it fails silently by irrelevance rather than by an explicit V7 block. `collectAutomatedValidityEvidence:132` uses `collectDominanceEvidence()` with the safe default 4, so the automated gate paths are correct; the vulnerable default lives only in the unused season-report helper.

**Fix.** Change the default to 4 (or remove the parameter) and wire the collector into the report path so V7 actually evaluates it.
