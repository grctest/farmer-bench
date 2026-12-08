# The lens-seed reconciler

Documentation-versus-artifact audit of the counterfactual lens harness: which seed is graded, whether any seed is profitable, and whether the committed lens entries agree with the prose. Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed; lens replays were not executed.

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially functional.)

The committed artifact is internally consistent: 120 lens counterfactuals, all recorded on seed 3, all `pass: true` with positive deltas. The current docs mostly agree with it: `lat.md/validity-evidence.md#Counterfactual lens harness` and `lat.md/scoring.md#NAV and counterfactual evidence` both state that all three reference seeds are unprofitable and that seed 3 is the fallback. The gaps are stale doc references named by the prompt and code comments that still call seed 3 "profitable".

## Enhancement pass

4 findings re-verified: 2 confirmed, 2 corrected (scope), 0 invalidated, 1 new (`NEW-01`). The verdict is unchanged. `F-51-2` and `F-51-4` now also cover the repeat claims at `scenario-library.ts:934` and `:949`; `NEW-01` records that `lat.md/scripts-and-tooling.md:29` still calls seed 3 "the shared profitable seed". The artifact's attempts (`scripted-year-baseline.json:14-44`) still mark all three seeds unprofitable - the originally cited `:14-41` stops inside the seed-3 attempt. Runtime not re-probed.

## Technical vs economic result

- Technical: seed selection is implemented and deterministic; the artifact matches a fallback-seed run set. Terminal hashes could not be re-derived without executing the harness.
- Economic: all three standalone scripted years are unprofitable (profit -23,045,970 / -27,508,202 / -16,597,981 cents). The lens deltas are relative careful-minus-control deltas on seed 3, not evidence that seed 3 is profitable.

## Stage documents

- [seed-selection.md](seed-selection.md)
- [lens-artifact-reconciliation.md](lens-artifact-reconciliation.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Design references

- `lat.md/validity-evidence.md#Counterfactual lens harness`
- `lat.md/scoring.md#NAV and counterfactual evidence`
- `lat.md/scoring.md#NAV and outcomes`
- `lat.md/validity.md#Publication gates`
