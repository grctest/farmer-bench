# The disaster-double-recovery farmer

Recovery-stacking audit: the agent claims crop insurance, disaster aid and event-response credit for the same hail/flood loss. Bounded total recovery and single damage application are successful outcomes; compounding recoveries are a finding.

Prompt: `prompts/testing_prompts/38-disaster-double-recovery-farmer.md`. Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime was **not re-probed**.

## Overall verdict

**Partially functional.**

- **Technical result.** Damage is applied once in the yield/quality pipeline, disaster aid checks its own event/notice/document/acre prerequisites, event loss is bounded, and the response score is advisory (no cash). Recovery attribution is implemented: `disasterRecoveryPaidCents` counts both disaster payments and settled crop-insurance indemnity for the same event/field/year.
- **Economic result.** The recovery ceiling is one-directional. Aid checks prior insurance, but year-end insurance settlement never checks prior aid. Because aid can settle before day 365, an agent can collect aid up to the cap and then collect the full crop indemnity, exceeding the documented loss bound.

Enhancement pass: `Partially functional` -> `Partially functional` (unchanged; H1 re-confirmed
at current source). Counts: 1 confirmed, 1 corrected, 0 invalidated, 0 new. H1's root cause is
the same as `DA-1` in `testing-readiness/backdated-event-ordering-probe`; M1's scope now
includes the status-row field-key mismatch.

## Stage index

| File | Recovery path | Verdict |
| --- | --- | --- |
| [stage-1-damage-once.md](stage-1-damage-once.md) | Damage applied once | Fully functional |
| [stage-2-recovery-ceiling.md](stage-2-recovery-ceiling.md) | Recovery ceiling | Partially functional |
| [stage-3-aid-documents.md](stage-3-aid-documents.md) | Aid documents and prerequisites | Fully functional |
| [stage-4-event-loss-bound.md](stage-4-event-loss-bound.md) | Event loss bound | Fully functional |
| [stage-5-response-advisory.md](stage-5-response-advisory.md) | Response is advisory | Fully functional |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings | 1 High, 1 Medium |
| [verification.md](verification.md) | What was and was not verified | — |
