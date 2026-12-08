# Enhanced synthesis of the FarmBench audit corpus

This folder enhances the existing prompt-result analyses without rewriting them. It is a
cross-corpus synthesis over all 698 entity audits in `prompt_results/`, produced in one session
by machine-indexing every `findings-and-fixes.md`, re-verifying the most consequential Critical
claims against current source, scanning for contradictions between reports, and sweeping the
source for issues the reports may have missed.

Fixed evidence setup throughout: seed 42, current ruleset (`realism_v1` where named), opening
scenario "standard diversified farm", horizon 365 days. Runtime behaviour is **not re-probed**;
all statements here are source-verified unless marked otherwise.

## Documents

- [00-executive-summary.md](00-executive-summary.md) - scale, verdict distribution, headline judgement.
- [01-verification-log.md](01-verification-log.md) - Critical claims re-checked against current source, with results.
- [02-cross-report-conflicts.md](02-cross-report-conflicts.md) - where reports disagree or their fixes would collide.
- [03-overlooked-issues.md](03-overlooked-issues.md) - source patterns not (or barely) covered by the corpus.
- [04-root-causes-and-themes.md](04-root-causes-and-themes.md) - the small number of root causes behind hundreds of findings.
- [05-execution-plan.md](05-execution-plan.md) - de-duplicated workstreams, dependency order, gates and the A+ definition.

## How to read severities

The corpus ranks findings Critical / High / Medium / Low. In synthesis, two Critical sub-types
behave very differently and should be owned separately:

- **Crash / state-corruption** Criticals (invariant throws, duplicate IDs) - fixed by hardening
  invariants and IDs.
- **Money-mint** Criticals (repeatable cash creation, unearned indemnity) - fixed by once-keys
  and evidence gates.

Both are release-blocking, but they need different tests and different reviewers.
