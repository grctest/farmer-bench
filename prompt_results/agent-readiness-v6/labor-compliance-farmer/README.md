# Prompt: The labour-compliance farmer

Audit report for `prompts/scenario-prompts/83-labor-compliance-farmer.md`, re-derived from current source on **2026-12-29**.

## Verdict

**Fully functional — all six findings remediated and verified (2026-12-31).**

- **Technical support: Fully functional.** The paperwork-clean employer loop is wired end to end from the public tools through engine mutation, Night passes, ledger, observation and invariants, and the F-01..F-06 defects from the 2026-12-29 audit are implemented and covered by targeted regression tests.
  - F-01 High: unfiled obligations now accrue nightly to the published cap, including on farms with no pre-existing labour seam.
  - F-02 Medium: late-record follow-ups are scoped to the record's own crop year.
  - F-03 Medium: `get_safety_status` publishes per-worker injury/illness, workers-comp coverage and a premium/claims summary, and includes `WORKER_ILLNESS` notices.
  - F-04 Low: late-filing previews match the eventual ledger settlement, including prior unfiled accruals.
  - F-05 Low: `advanceLabourComplianceNight` is the single owner of unfiled-obligation charges.
  - F-06 Low: `file_labour_compliance` echoes its created `recordId`.
- **Economic result: supported by source arithmetic; no fatal 365-day persona probe.** The F-01 inversion (never filing ~30x cheaper than filing late) is removed: an unfiled obligation now accrues to the same published cap as a late filing. The only committed 365-day artifact (`docs/reference/scripted-year-baseline.json`) is not this persona and is unprofitable on all three seeds, so it does not establish persona profitability; no fixed-seed season probe was run in this remediation pass.

## Pre-remediation snapshot (2026-12-29 audit)

The following is the original audit verdict, preserved as evidence of the pre-remediation state. Every finding it lists is now implemented and verified — see [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31) and [verification.md](verification.md#implementation-verification-2026-12-31).

> **Partially functional**
>
> - **Technical support: Partially functional.** The paperwork-clean employer loop is wired end to end from the public tools through engine mutation, Night passes, ledger, observation and invariants. Filings, PPE and payroll are exposed, reachable and executed. However, the core penalty authority is economically broken: an unfiled filing is charged once on the first night past its deadline and then marker-frozen, so it never accrues to the published cap, while filing late can reach the full cap (F-01, High). A second-year re-charge of a one-day-late record and an observability gap in `get_safety_status` are also open (F-02, F-03).
> - **Economic result: not re-probed.** No fixed-seed public-dispatcher probe or 365-day season was executed in this pass (no explicit operator authorization was supplied). The only committed 365-day artifact (`docs/reference/scripted-year-baseline.json`) is not this persona and is unprofitable on all three seeds, so it does not establish persona profitability.

## Evidence classes used

- `source-verified` — read from current `src/farmbench` and `lat.md/` on 2026-12-29.
- `committed-artifact` — committed JSON/backdocs already in the repo (e.g. the scripted-year baseline).
- `historical` — prior audit reports, used as leads only.
- `runtime-probed` — none. No dispatcher probe, season run, `bun test`, live provider or check chain was run.

## Seed, ruleset, opening scenario, horizon

| Field | Value | Source |
|---|---|---|
| Ruleset | `standard` | `docs/reference/scripted-year-baseline.json` (`committed-artifact`) |
| Committed reference seeds | `1`, `2`, `3`; `scenarioSeed = 1` | same artifact |
| Horizon | 365 days, 1 year, 4 interactive phases/day (`morning`/`afternoon`/`evening`/`night`), 1,460 ticks | `docs/reference/scripted-year-baseline.json` + `lat.md` |
| Opening scenario | `buildStartingState` standard catalog opening (35,110,638c opening NAV in the reference artifact) | `src/farmbench/engine/scenario.ts#buildStartingState` |
| Probe | none executed | — |

## Report contents

- [verification.md](verification.md) — symbol/schema/availability verification and evidence log
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, positive/negative regressions
- [stage-1-orientation.md](stage-1-orientation.md) — orientation and observability
- [stage-2-filings.md](stage-2-filings.md) — `file_labour_compliance`
- [stage-3-follow-ups.md](stage-3-follow-ups.md) — `advanceLabourComplianceNight`
- [stage-4-ppe.md](stage-4-ppe.md) — `buy_ppe` and the injury path
- [stage-5-payroll.md](stage-5-payroll.md) — `pay_payroll`, `settleWorkerPay` and `payrollPenaltyNight`
- [stage-6-scope-limits.md](stage-6-scope-limits.md) — full-working-age assumption and no age-gated exemptions
- [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) — cash/NAV reach, second annual cycle, technical vs economic split

## Method

1. Read the required `lat.md/` design docs (compliance-trade, machinery-labor, environmental-systems, finance, finance-night, community-welfare, scoring, scheduler, tool-catalog, tool-plumbing, validity-evidence), plus `README.md` and `CHANGELOG.md`.
2. Re-derived reality from current `src/farmbench` starting at `TOOL_REGISTRY`, then `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys` and the handler → engine → Night → observation → ledger/scoring → invariants chain.
3. Ran a read-only module introspection with `bun run` over `exportToolSchemas()` / `validateToolArgs()` / `TOOL_REGISTRY` (no simulation, no dispatcher invocation, no provider). Everything in this report is `source-verified` unless labelled otherwise.
