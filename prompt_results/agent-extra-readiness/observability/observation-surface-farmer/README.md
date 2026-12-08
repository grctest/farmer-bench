# Observation-surface farmer audit

Lens: every actionable `Observation` slice appears on a seeded run and names a tool that can act on it.

## Verdict

**Partially functional -> Partially functional (unchanged by the enhancement pass).** The observe surface is exposed and the main actionable slices (readiness, pending inputs, cash flow, active domains, opportunities, notices) are projected by `buildObservation`. Three defects remain: readiness declares alternative-path fields that no producer ever fills, the two pending-input views in one observation disagree, and synthetic cold-exposure notices are appended after the notice cap so counts no longer reconcile.

## Technical vs economic result

- Technical: tool registration, projection and caching are source-verified. See `stage-*.md`.
- Economic: a full 365-day `--seed 1` run was **not re-probed** in this environment (no dispatcher probe authorized); no claim is made that the gaps block a profitable year. They are perception gaps, not settlement changes.

## Index

| File | Stage |
| --- | --- |
| `stage-1-tool-exposure.md` | observe tool registered/routed |
| `stage-2-slice-inventory.md` | Observation fields vs actionable state |
| `stage-3-readiness-visibility.md` | herd/crew readiness reaches observation |
| `stage-4-pending-inputs-cash-flow.md` | pending inputs and cash flow |
| `stage-5-domain-slices.md` | active domains have slices |
| `stage-6-enabling-tools.md` | actionable slices name a tool |
| `stage-7-caching.md` | cachedObservation freshness |
| `stage-8-evidence-settlement.md` | 365-day evidence |
| `findings-and-fixes.md` | ranked findings |
| `verification.md` | what was and was not verified |

Fixed setup: seed 42 (audit default), current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**.

Enhancement pass: OS-01 and OS-02 re-derived from current source and confirmed; OS-03 superseded by notice-cap NC-02 (same root cause); 0 corrected, 0 invalidated, 1 new Low finding (cache key misses transcript phase/fingerprint). Counts: 2 confirmed / 0 corrected / 0 invalidated / 1 new; 1 superseded. Runtime not re-probed.
