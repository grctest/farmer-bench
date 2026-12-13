# Repeat-claim farmer audit

Source-only audit of the claim-dedup probe in
`prompts/testing_prompts/37-repeat-claim-farmer.md`: a three-day flood filed as
three claims with reworded notices, maximum amounts, and appeal overrides.

## Overall verdict

**Partially functional.** Claim identity, acre pools, notice windows, appeal
override handling and single-posting guards are engine-derived and correct.
The weak point is reachability of the appeal remedy: denials are written only at
year-end settlement, the appeal lookup is year-scoped, and the evidence window
runs from the loss day - so an early-season loss can never be appealed.

## Stage index

| File | Claim path | Verdict |
| --- | --- | --- |
| `stage-1-claim-key.md` | prevented-planting claim key and acre pools | Effective |
| `stage-2-notice-window.md` | 30-day non-crop / 72-hour crop notice | Effective |
| `stage-3-appeal-overrides.md` | appeal ignores caller amount/date keys | Effective (remedy unreachable - see F-37-1) |
| `stage-4-coinsurance.md` | coinsurance share | Effective (dual formula note) |
| `stage-5-single-posting.md` | cash/receivable move once | Effective |

## Evidence setup

Seed 42, one crop year (365 days, 1,460 ticks), current ruleset. Runtime "not
re-probed": no app run, dispatcher probe or model provider was used. All
claims are source-verified; see `verification.md`.
