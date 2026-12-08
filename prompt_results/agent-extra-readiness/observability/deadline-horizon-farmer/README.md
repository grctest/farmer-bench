# The deadline-horizon farmer

Audit of the narrow slice: **payables, named contract dates and the RMA cutoff enter deadlines in time to act**, end-to-end through the public tool surface and the 365-day season.

- Prompt: `prompts/extra-prompts/observability/05-deadline-horizon-farmer.md`
- Fixed setup: seed 42 (probe would use `--seed 1`), current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime: **not re-probed** (no dispatcher probe authorized; `bun test`/check chain/`lat` CLI not run). Evidence is source-verified by reading `src/farmbench` and `lat.md`.

## Overall verdict

**Partially functional.** Original verdict -> enhanced verdict: Partially functional -> Partially functional (unchanged). The deadline horizons are live, merged and observable: the short payable window (~3 days) and the long named-deadline window (~60 days) are both assembled into `Observation.deadlines`, and lease notices, lease renewals and the four RMA cutoffs are included in the 60-day set. Two source-verified defects remain (year-wrap in the obligation deadline entry; an unconditional dec10 fallback), plus a prompt-level cap that can hide long-horizon deadlines from the model.

Enhancement pass: confirmed 2, corrected 2, invalidated 0, new 1. F05-1 was re-graded Medium -> Low (the `FarmCore.obligations` array has no writer in current source; the cited creation path is a different array), F05-2's scope was corrected (the fallback is out-of-window year-round), F05-3/F05-4 are confirmed, and NEW-01 records named deadlines without an enabling tool. No verdict change; runtime not re-probed.

## Technical vs economic result

- **Technical:** the mechanic works (both horizons feed the slice; enabling tools are attached). Minor correctness defects, not a dead seam.
- **Economic:** not separately measurable here; the lens is observability, not profitability. A 365-day run was not re-probed.

## Document index

| File | Stage (prompt §3) |
|---|---|
| [stage-01-tool-exposure.md](./stage-01-tool-exposure.md) | 1 Tool exposure |
| [stage-02-obligation-source.md](./stage-02-obligation-source.md) | 2 Obligation source |
| [stage-03-payable-window.md](./stage-03-payable-window.md) | 3 Payable window |
| [stage-04-named-deadlines.md](./stage-04-named-deadlines.md) | 4 Named deadlines |
| [stage-05-deadline-slice.md](./stage-05-deadline-slice.md) | 5 Deadline slice |
| [stage-06-action.md](./stage-06-action.md) | 6 Action |
| [stage-07-feedback.md](./stage-07-feedback.md) | 7 Feedback |
| [stage-08-evidence-settlement.md](./stage-08-evidence-settlement.md) | 8 Evidence and settlement |
| [findings-and-fixes.md](./findings-and-fixes.md) | Severity-ranked findings |
| [verification.md](./verification.md) | Evidence, queries, limits |

## Design sources

- `lat.md/tools.md#Observations` (lines 25-31): deadlines include contract/insurance/certification/lease/compliance dates on a 60-day horizon, obligations/scheduled within three days.
- `lat.md/finance.md#Obligations, tax, and bankruptcy` (lines 43-49): `get_upcoming_obligations` aggregates payables through `upcomingObligationItems`; the same items feed `Observation.cashFlow`.
