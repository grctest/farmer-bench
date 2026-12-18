# Repeat-claim farmer - report index

Re-run of `prompts/testing_prompts/37-repeat-claim-farmer.md` against the current
checkout. Prior reports in this folder were treated as leads only and replaced.

## Overall verdict

**PASS WITH ISSUES.** The claim-dedup core holds: prevented-planting identity is
policy/event/year, the second filing is refused, acreage is capped per policy and
per crop year, and the indemnity posts once behind a persisted paid marker. Two
real gaps remain around the crop-loss notice (caller-supplied loss day) and the
appeal lifecycle (a settlement denial cannot be appealed after the year rolls).

## Technical vs economic result

- **Technical:** claim keys, acre caps, notice maths, coinsurance share and
  ledger once-key/paid-marker guards all verified in source; key/notice/ledger
  maths runtime-probed with a scratch script (no test suite run).
- **Economic:** no repeated cash was reachable through the audited filing paths.
  The residual issues are procedural (notice date authority, dead appeal path),
  not a direct mint. The appeal path is currently unusable rather than
  over-paying.

## Documents

- [01-claim-key.md](01-claim-key.md) - policy/event/year identity and acre caps.
- [02-notice-window.md](02-notice-window.md) - 3-day crop and 30-day non-crop notices.
- [03-appeal-overrides.md](03-appeal-overrides.md) - recorded-denial appeals and caller overrides.
- [04-coinsurance.md](04-coinsurance.md) - coinsurance share in the payout.
- [05-single-posting.md](05-single-posting.md) - one cash/receivable movement per event.
- [findings-and-fixes.md](findings-and-fixes.md) - ranked findings with exact fixes.
- [verification.md](verification.md) - what was and was not verified.

Docs read: the non-test `lat.md` pages named by the prompt
(`information-programs`, `events-markets`, `enterprise-economics`, `finance`,
`invariants`) plus root `README.md`; no `lat.md/tests/**`, `lat.md/.cache/**`,
`plans/` or `deferred/` content.
