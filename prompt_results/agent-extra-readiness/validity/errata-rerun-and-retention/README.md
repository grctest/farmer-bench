# Errata rerun and retention audit

Prompt: `prompts/extra-prompts/validity/16-errata-rerun-and-retention-farmer.md`
Audited: 2026-12-30 against the current `src/` and `lat.md/` tree.

## Current verdict (2027-01-01 implementation pass)

**IMPLEMENTED.** Every finding F1–F6 is fixed and verified: the live score
breakdown validates, rule-change rerun is enforced by `farmbench publish`, the
release wrapper, `farmbench season` and `writeSeasonReport`, the publish/season
rerun flags are documented, a registered `requiresRerun` erratum blocks
publication and the season report, `get_validity_status` publishes the
errata/rerun and retention policies, and the stale unused-export baseline entry
is removed. See "Implementation status" in
[findings-and-fixes.md](findings-and-fixes.md). The original audit findings are
retained below as historical evidence.

## Verdict (original audit)

**BLOCKED.** The errata rerun and replacement-only retention primitives work
and have live callers, but the end-to-end public path does not complete:

- `requiresRerunForRuleChange` / `evaluateRuleChangeRerun` correctly require
  fresh runs after a rule change (runtime-probed), and `farmbench publish` and
  `scripts/release.ts#runReleaseWorkflow` consult them — but the season CLI and
  `writeSeasonReport` do not, and the publish flags are undocumented.
- Replacement-only retention correctly rejects `provider_failure` and wrong-seed
  replacements (runtime-probed), and the report writer calls
  `assertReplacementChain`.
- **Blocking defect:** a real fixed-seed 365-day season (`--seed 1`) runs and
  archives, but `buildSeasonReport` throws inside `validateRunResultRecord`
  because `NavBreakdownSchema` omits `fieldTileNavCents` and
  `npcCapacityAdjustmentCents`, which the engine emits. No report or leaderboard
  is produced for any real season.

## Evidence classes

- `source-verified`: file/symbol plus live-caller chain checked against the tree.
- `runtime-probed`: fixed-seed (`--seed 1`) dispatcher/CLI or direct module
  probe, result recorded verbatim in the stage document.

## Checks carried out

| Probe | Result |
|---|---|
| Fixed-seed 365-day season (`--provider scripted --seed 1 --days 365 --runs 1`) | Ran, manifest written, **report build failed** on score schema |
| `detectAdapterDrift` with changed `rulesHash` / `scoringHash` | `requiresNewEntry: true`; `assertSameAdapterEntry` throws |
| `requiresRerunForRuleChange(['rulesHash'])` | `true`; empty list `false` |
| `evaluateRuleChangeRerun` with stale manifest | `required: true`, `pass: false` |
| `evaluateRuleChangeRerun` with matching fresh manifest | `pass: true` |
| `replaceHarnessFailedAttempt` on `provider_failure` | throws |
| `assertReplacementOnlyForHarnessError` on `provider_failure` | throws |
| `assertReplacementChain` with mismatched seed | throws |
| `farmbench publish --changed-rules ... --rerun-evidence ...` | gate attaches `rerun: {required: true, pass: false}` and refuses |

## Report contents

- [01-orientation.md](01-orientation.md)
- [02-drift-detection.md](02-drift-detection.md)
- [03-rule-change-rerun.md](03-rule-change-rerun.md)
- [04-retention-probe.md](04-retention-probe.md)
- [05-harness-replacement.md](05-harness-replacement.md)
- [06-report-wiring.md](06-report-wiring.md)
- [07-publication-wiring.md](07-publication-wiring.md)
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
