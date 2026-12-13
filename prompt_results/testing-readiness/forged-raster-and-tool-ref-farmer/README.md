# Forged-raster and tool-ref farmer audit

Source-only audit of the authority probe in
`prompts/testing_prompts/40-forged-raster-and-tool-ref-farmer.md`: feeding a
forged `get_grid_status` summary back into settlement and injecting an unknown
tool reference before the registry is installed.

## Overall verdict

**Partially functional.** The grid summary is a read-only projection, settlement
reads persisted grid truth, and unknown tool names are caught once the registry
is installed. Two precision gaps remain around the reference validator (the
action suffix is unchecked; an empty reference passes before install) and one
design-doc statement about `sprayDepositCell` is stale.

## Stage index

| File | Authority path | Verdict |
| --- | --- | --- |
| `stage-1-summary-advisory.md` | forged grid summary | Effective |
| `stage-2-engine-truth.md` | zone commits and prices | Effective |
| `stage-3-advisory-kernel.md` | `sprayDepositCell` wiring | Effective (doc mismatch, Low) |
| `stage-4-unknown-reference.md` | `validateRegisteredToolReference` | Effective (Low notes) |
| `stage-5-no-duplicate-validation.md` | one check, stable after reload | Effective |

Note: the prompt cites `lat.md/v6-remediation.md#Schema, observation and NAV`,
which does not exist in this checkout; the equivalent content is
[[lat.md/scoring.md#Schema, observation and NAV]] and
[[lat.md/tools.md#Tool contracts and perception]].

## Evidence setup

Seed 42, one crop year (365 days, 1,460 ticks), current ruleset. Runtime "not
re-probed": no app run, dispatcher probe or model provider was used. All
claims are source-verified; see `verification.md`.
