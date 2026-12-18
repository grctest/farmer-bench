# Stage 6 — Settlement

**Question:** do cash, NAV and outcomes match across every stance run?

## What works (source-verified)

- Canonical settlement is a function of `FarmState` + tool actions + seed-addressed RNG: `engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `engine/scoring.ts#scoreFarmRun`, `engine/facade.ts#stateHash` and `#navSnapshot` (`lat.md/design-decisions.md#Determinism first`, `#Hash order`, `#Comparability contracts`). None of these reads stance.
- `src/farmbench/season/attempt.ts` records `stance: options.stance ?? DEFAULT_STANCE` on the attempt manifest (278, 351, 403, 668) but computes `score` from `opening`/terminal state and `outcome` (e.g. 265–280). `season/manifests.ts:51` pins `stance` as a manifest field, and `season/reports.ts#adapterIdentity` (277–287) includes it only to **detect adapter drift** and keep incomparable runs off one board — metadata, not a score input.
- `src/farmbench/validity/gates.ts#evaluateFairness` (736, 751–752, 801, 807) requires all models to share the same stance string. That is a comparability precondition (a board may not mix stances), not a settlement adjustment: changing the label cannot alter cash, `navCents` or outcome for the same actions.
- `runner/results.ts#ResultProvenance` carries optional `stance` (209–210, 562, 589) as provenance; `engine/scoring.ts` haircut tables and basis rules have no stance term.

## What is broken / missing for an AI agent

- No runtime re-probe was permitted, so "cash/NAV/outcomes match across stances" is a static conclusion (no stance read in any settlement path), not an observed result. **F8 (Low)** covers the missing invariance test.
- **F9 (Low)** matters here: `settings.ts#resolveRunSettings` defaults stance to `pragmatist` while `season/attempt.ts` defaults to `none`. A run that omits an explicit stance can therefore be labelled differently depending on entry point, which muddies provenance even though settlement is unchanged.

## Fix

Keep settlement as-is; add the invariance test from stage 5 and unify the stance default from stage 1 so the manifest label is unambiguous. If a verifier needs to prove freeze, publish the equality evidence (stateHash/NAV/cash/tool envelopes) in the same fairness bundle as the stance label.

*Evidence: source-verified. No runtime probe was run.*
