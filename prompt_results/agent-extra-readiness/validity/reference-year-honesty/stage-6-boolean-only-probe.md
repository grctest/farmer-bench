# Stage 6 — Boolean-only probe

**Verdict: PASS source-verified (suspicion false).** The check compares numeric fields, not only `profitable`. The tamper probe itself was **not executed** (bun absent).

**Doc intent.** Prompt: "try mismatched NAV/profit/lot figures paired with a consistent `profitable` boolean; does the check pass or fail?"

**Source-verified scenario.** Construct a committed attempt for seed 1 with `profitable:false` (matching a recomputed unprofitable year) but `terminalNavCents`, `profitCents` or `harvestedCropLots` changed. `check-reference-year.ts:83-95` iterates the numeric tuple and pushes `"<field> drift for seed 1: <recorded> != <expected>"` for each mismatch; `:220-226` then prints and exits 1. Because the comparison is unconditional (it does not branch on `profitable`, except for the separate consistency rules at `:48-63`), the check **fails** even with a consistent boolean. A `profitable:true` + negative profit combination also fails at `:48-55`. No code path accepts numeric drift.

**Runtime-probed.** Not executed — `node scripts/check-reference-year.ts` aborted on a `bun:` ESM specifier; bun is unavailable. This stage is a source-verified scenario analysis, not a run observation.

**Agent impact.** Good: honesty of numeric evidence is real, so the artifact cannot be falsified by flipping only the boolean.

**Fix.** None. Add a regression test that tampers a numeric field while keeping `profitable` consistent, if not covered by `tests/unit-scripts`.
