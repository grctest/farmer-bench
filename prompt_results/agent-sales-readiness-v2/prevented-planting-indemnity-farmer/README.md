# 69 - The prevented-planting-indemnity farmer

Audit of the prevented-planting lens of FarmBench: APH yield history, premium subsidy shares, and prevented-planting notice/dedupe rules settling one honest indemnity after a weather-caused planting failure.

- Prompt: `prompts/sales-prompts/69-prevented-planting-indemnity-farmer.md`
- Codebase: `/workspace/farmer-bench`
- Probe convention (no probe executed): `--seed 1`
- Evidence labels: **source-verified** (this run), **committed-artifact** (existing reference docs), **runtime-probed** (none in this run).

The operator forbade running the test suite for compute reasons, so every claim below is source-verified from live callers, constants and settlement code; no test or benchmark was executed and no source file was changed. Where a runtime probe would normally be cited, this audit cites the live-caller chain instead.

## Verdict

**Partial - the per-acre maths is authority-bound, but the indemnity is not.** The APH-per-acre, coverage level and prevented-planting factor all come from engine state, and a filed claim settles through a real balanced `cash`/`other_income` posting that is deduped per policy/event/year. However the *acreage multiplier* is caller-asserted at both `file_acreage_report` and `enroll_insurance`, the prevented-planting payment settles on the same Night it is filed with no later reconciliation, and the premium/subsidy numbers disagree across three published surfaces. A caller can therefore inflate the indemnity by orders of magnitude even though it cannot inflate the per-acre rate.

## Stage documents

| Stage | Document | Status | Headline |
|---|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | partial | Status exists, but APH provenance is hardcoded and three acreage/premium deadline authorities disagree |
| 2 APH authority | [stage-2-aph-authority.md](stage-2-aph-authority.md) | partial | `aphYieldFromHistory` is correct, but the 4-year gate makes it unreachable in a 365-day scored run |
| 3 Premium split | [stage-3-premium-split.md](stage-3-premium-split.md) | broken | `insurancePremium` has no caller; the live premium is a different number and is subsidised twice |
| 4 Dedupe | [stage-4-dedupe.md](stage-4-dedupe.md) | mostly works | Policy/event/year key and acre pools hold; event identity is type-level, not instance-level |
| 5 Outcome | [stage-5-outcome.md](stage-5-outcome.md) | broken | One real posting, but caller acreage mints it and the same-night payout is never reconciled against later planting |

Full severity-ranked list with exact fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Scope guardrails honoured

The audit stays on the farming-operations loop. Owner home life and succession are out of scope; no unrelated tech tree was audited except where the insurance loop depends on it (programs acreage filing, compliance filings, event staging, finance Night order, ledger).
