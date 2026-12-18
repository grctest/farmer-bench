# Stage 8 - Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that
truncation and sorting stay honest, or is the mechanic cosmetic?

**Result: the mechanic is real and guaranteed to bind; the honesty evidence is
thin and the prompt-side cap has none.** No season was run in this audit
(operator brief: no tests or long simulations), so this stage reports the
static reachability chain and committed evidence instead of a `--seed 1`
probe.

## The mechanic is live, not cosmetic

1. **Every provider round.** `src/farmbench/providers/session.ts#runProviderDay`
   calls `src/farmbench/providers/prompt.ts#buildDayPrompt` each round;
   `buildDayPrompt` reads `cachedObservation(session.run.state, ...)`
   (`src/farmbench/engine/observe.ts#cachedObservation`) and then runs the trim
   loop, whose first step caps notices (prompt.ts, lines 701-708).
2. **Every observation tool call.** `src/farmbench/runner/dispatcher.ts#invokeTool`
   projects `get_observation` through
   `observationWithSessionContext` and `boundToolResultData` (lines 1048-1054).
3. **The cap must bind in a 365-day season.** The opening farm has no notices
   (`src/farmbench/engine/scenario.ts#buildStartingState`, line 798), and no
   production path prunes `state.notices` (stage 2). With at least one notice
   per day the engine's 100-cap binds by day 100 and the prompt's 25-cap by day
   25; a real season emits several per day (weather, finance, work orders,
   market reports), and winter adds one synthetic cold-exposure notice per
   eligible machine. So truncation is not a corner case - it is the normal
   steady state of a full season.
4. **Nothing settles from the truncated view.** A grep for
   `observation.notices` finds only the prompt and the observability transform;
   `src/farmbench/engine/scoring.ts` never reads notices. Settlement and
   invariants read `state.notices` (for example the co-op patronage guard in
   `src/farmbench/engine/state/invariants.ts`, lines 316-321), which the cap
   never modifies. Truncation is a decision-support defect, not a settlement
   one - the farm state stays complete and replayable.

## Committed evidence that exists

- `tests/unit/engine/p0-observation-pipeline.test.ts` - 120 notices with 40
  actionable -> 100 visible, 20 dropped, 40 actionable; 140 actionable -> 100
  visible, 40 dropped.
- `tests/unit/engine/enh-w43-observation-visibility.test.ts` - sorted-by-code-
  unit assertion, count reconciliation, and the cold-exposure displacement
  assertion (all synthetic notices survive alongside 120 persisted ones).
- `tests/unit/engine/wave4-observation-fixes.test.ts` and
  `tests/unit/engine/wave5-alert-fan-in-notice-delta.test.ts` - `noticesDropped`
  and delta fields.
- `src/_elysia/app/tests/observation.test.ts` - dashboard projection keeps
  `noticeCount = notices.length + noticesDropped`.

## Evidence that does not exist

- **No test of the prompt 25-notice trim.** The provider prompt suites
  (`tests/unit/providers/*`) contain no notice case; the only `trimmedSections`
  reference is a dashboard fixture in `src/_elysia/app/tests/prompt-budget.test.ts`.
  H1 (stage 4) is therefore unprotected against regression.
- **No long-year notice evidence in the reference artifact.**
  `docs/reference/scripted-year-baseline.json` records outcome, opening/terminal
  NAV, profit, harvested lots and final hash per seed - no notice counts,
  drops, or cap state. The golden canary is 24 ticks
  (`lat.md/testing.md#Golden runs`), so no committed artifact observes the cap
  across a season.
- **The only twin/dedup evidence is opt-in.** `FARMBENCH_VALIDATE_SUMMARY=1`
  enables the synthetic-key assertion (stage 7), so a default run collects no
  notice-dedup evidence at all.
- **No burst probe was run here.** Under the operator brief a fixed-seed
  dispatcher probe was replaced by the live-caller chains above; the committed
  unit tests are cited as sources, not as executed results.

## Verdict

The mechanic is observable and live; it is not cosmetic. What is missing is
evidence of *honesty*: the engine seam is tested and reconciles, but the layer
that actually reaches the model - the prompt trim - has no disclosure, no
test and no artifact. On current inspection it is not honest (H1), so a
fixed-seed season would show the agent receiving 25 id-chosen notices beside a
count that says 100.

## Recommended evidence to add

1. A provider prompt test with 100 id-sorted notices asserting the retained 25
   are the highest-ranked (not lexicographically last), and that
   `PromptWindow` carries `droppedNoticeIds` and enabling tools.
2. An artifact field in the reference-year baseline for
   `noticesTotal`/`noticesVisible`/`noticesDropped` at terminal state, so a
   season-level regression is visible.
3. A default-tier notice dedup assertion over real notice ids.
