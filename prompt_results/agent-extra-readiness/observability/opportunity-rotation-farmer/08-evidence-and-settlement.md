# Stage 8 — Evidence and settlement

**Stage question:** does a fixed-seed 365-day year produce observable evidence that opportunities rotate, or is the mechanic cosmetic?

## Documented contract

The audit prompt requires evidence that the rotation mechanic is live and observable, not cosmetic, and every finding to cite a file/symbol pair or a fixed-seed probe. `lat.md/design-decisions.md#Evidence over claims` sets the repo-wide rule: "Publication requires collected artifacts, not prose assertions."

## What evidence exists

| Claim | Evidence | Where |
| --- | --- | --- |
| A newly active apiary changes the observed opportunity set | Unit test asserts `manage_bees` appears after adding a colony | `tests/unit/agent-readiness-wave-h.test.ts` 63–87 |
| The slice is bounded at 8 and keeps at most one critical lever | Unit test | `tests/unit/w3-observation.test.ts` 344–366 |
| Observation and the discovery tool agree on tools | Unit test | `tests/unit/tools/crew-hint.test.ts` 38–55 |
| Related levers are visible on a multi-enterprise fixture | Unit test over the full list (not the slice) | `tests/unit/agent-readiness-v2-crossfile.test.ts` 555–587 |
| Land-enterprise pre-commit relevance | Unit test over an **orphan** helper, not the live switch | `tests/unit/w3-land-water.test.ts` 100–114 |

## What is broken or missing

### ORF-13 (Medium) — no fixed-seed artifact, golden, lens or validity gate covers opportunity rotation

- The committed 365-day reference artifact `docs/reference/scripted-year-baseline.json` contains no opportunity data (search for `opportunit` yields nothing); `scripts/check-reference-year.ts` therefore recomputes no rotation evidence.
- No lifecycle driver or V6 persona lens references opportunities: searches over `src/farmbench/runner` and `src/farmbench/validity` for `opportunit` return no matches. The 120 counterfactual lenses and 24 v6 persona lanes in `lat.md/scoring.md#Evidence and counterfactual lanes` price seams, not the opportunity feed.
- There is no pivot-season driver. `dairy_day_loop` and `apiary_season_loop` (`src/farmbench/runner/lifecycle-drivers.ts` 910–927) only call `inspect`; nothing activates a domain mid-run.
- The only rotation test is the apiary case (relevance 35, guaranteed to win the slice). Nothing covers a domain whose lever relevance is 25 or lower (aquaculture, storage, market), a phase transition, or the `missing`/`noisy` fidelity interaction.
- The golden canary (`tests/golden/canary-hashes.ts`) pins 24 ticks of a no-op run, which has almost no opportunity churn; it would not catch a rotation regression.

**Fix (file/symbol level):**
1. Add a scripted pivot driver (e.g. `opportunity_pivot_year`) in `src/farmbench/runner/lifecycle-drivers.ts` that buys a herd, establishes an apiary, builds a pond and a structure on a fixed seed, and records the observed lever ids per phase.
2. Extend `runScriptedFarmYears`/`ScriptedRunResult` (`src/farmbench/runner/scripted.ts`) with an opportunity trace, and add it to `docs/reference/scripted-year-baseline.json` behind `scripts/check-reference-year.ts`.
3. Add a validity counterfactual lens for the opportunity feed (careful = full feed, control = empty slice) so the rotation mechanic has paired evidence like the other 120 lenses.
4. Add unit tests for the four missing cases listed in ORF-01/ORF-04/ORF-02.
5. Add a dashboard/season report column `opportunityRotation` (unique lever ids seen / catalog) so a season can show whether rotation happened.

## Settlement note

The opportunity list is intentionally observation-only: it is not a settlement input and moves no cash. That is correct for a discovery aid, and no finding asks it to settle. The problem is that its *rotation behavior* has no evidence path at all, so a regression in `selectObservedOpportunities` or `opportunityRelevance` would ship silently except for the one apiary test.

## Verdict

**Cosmetic beyond apiary (ORF-13).** The feed is live and deterministic, but a fixed-seed 365-day year produces no observable evidence that opportunities rotate, and the only proof is an apiary test that passes because its lever has the highest static relevance.
