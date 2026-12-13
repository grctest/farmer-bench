# Errata rerun and retention farmer - audit index

Lens: a rule change forces a rerun and replacement-only retention bounds published evidence.

## Overall verdict

**Conditional pass.** The rule-change rerun gate is live in the release workflow (`requiresRerunForRuleChange` is called by `evaluateRuleChangeRerun`, which blocks in `runReleaseWorkflow`), and replacement-only policy is enforced at season-report write time through `assertReplacementChain` -> `assertReplacementOnlyForHarnessError`. The gaps are that stale-evidence refusal exists only in the release wrapper (not in `publish` or the report), the errata register's `requiresRerun` reaches only advisory evidence, adapter-drift detection is reachable only through the never-collected V12, and the retention chain passes "same seed" as season equality.

## Technical result

- 0 High, 2 Medium, 2 Low, 1 Info findings (see `findings-and-fixes.md`).
- Runtime: **not re-probed**. Source-only audit; no season, release or replacement was executed.

## Economic result

Not applicable: the lens is evidence retention and rerun policy, not farm economics. A 365-day season is the source of the evidence being retained; no economic rule changes.

## Documents

- `stage-1-orientation.md` ... `stage-8-evidence-settlement.md`.
- `findings-and-fixes.md`.

## Design docs cited

`lat.md/validity.md#Publication gates`; `lat.md/season-workflows.md#Reports`; `lat.md/validity-evidence.md#Baselines`; root `README.md`.

## Source anchors

`src/farmbench/validity/errata.ts`, `src/farmbench/validity/retention.ts`, `src/farmbench/validity/bundles.ts`, `src/farmbench/season/manager.ts`, `src/farmbench/season/reports.ts`, `src/farmbench/public/ops-season.ts`, `scripts/release.ts`.
