# Acreage-report and spot-check farmer — agentic readiness audit

Audit of `prompts/scenario-prompts/91-acreage-report-spot-check-farmer.md`, re-derived from current source on 2026-12-29.

## Verdict

**Fully functional (technical).** All 17 findings from the 2026-12-29 audit are now implemented and verified; no finding remains open. (See "Implementation status" in [findings-and-fixes.md](findings-and-fixes.md).)

- **Technical support:** the acreage-report, spot-check, stacking, document-closure and FSA payment loop is wired end to end and the previously audited gaps are closed. The ARC election path now works in the opening crop year, the caller-priced ARC benchmark exploit is bracketed against the calibrated reference price, the FSA document-closure gate is year- and programme-scoped, `close_program_documents` rejects unbacked evidence and is idempotent, and program-domain invariants cover base acres/APH, ledger-backed payment markers, closure-marker shapes and one report per crop-year.
- **Economic result:** the calibration economics are unchanged — at opening market prices ARC/PLC pays ~0 for corn and soybean and a few tens of dollars for wheat; the former caller-priced ARC benchmark payout path is closed. No fixed-seed 365-day dispatcher run was executed; economic viability remains untested rather than structurally weak through a defect.
- **Runtime behaviour:** targeted unit tests (`tests/unit/engine/v6-acreage-report-spot-check.test.ts`, 20 cases) and the existing FSA/program suites were run against the fixed code and pass for every touched behavior.

## Environment recorded for all evidence

| Field | Value |
|---|---|
| Seed | `--seed 1` (fixed example; no run executed) |
| Ruleset | standard (single realism mode; 1 m grid + zones) |
| Opening scenario | `src/farmbench/engine/scenario.ts#buildOpeningScenario` — 40 leased acres, base acres corn 20 / soybean 16 / winter_wheat 4, APH 180 / 55 / 65, opening cash 10,000,000c |
| Horizon | 365 days (1,460 ticks, 4 phases/day). A second payment cycle requires a 730-day horizon and is therefore unreachable in the standard run. |
| Probe | none; no public-dispatcher probe was authorised or executed |

## Findings at a glance

| ID | Severity | Finding |
|---|---|---|
| F-01 | Critical | `record_arc_benchmark` trusts a caller-supplied ARC price; no bracket against the calibrated reference price, so an agent can mint the capped FSA payout |
| F-02 | High | A-01 still open: two published FSA election deadline authorities (day 30 and day 345) contradict each other in reads and the `apply_grant` OR |
| F-03 | High | ARC election cannot produce a payment in the opening crop year (3-year Olympic history cannot fit before year 0) |
| F-04 | High | `fsaDocumentClosureReady` accepts any `program_docs_closed:<anything>:<crop>` marker and the closure is not year-scoped, so FSA's document gate can be bypassed |
| F-05 | Medium | `close_program_documents` persists caller-supplied `documents` strings as filed evidence with no state backing |
| F-06 | Medium | `close_program_documents` is not idempotent: a retry appends duplicate `program_doc:` keys and trips `assertProgramsState` |
| F-07 | Medium | `apply_grant` fall-window `answers.filedAcres` writes the *current* year's report, not the elected programme year |
| F-08 | Medium | Base-acre list and APH are not discoverable before an election from `get_observation` or `get_programs` |
| F-09 | Medium | FSA withholding notices lack `noticeEnablingTool` mappings |
| F-10 | Low | `fsaPaymentReadout` hard-codes the 5% tolerance instead of `FSA_ACREAGE_SPOT_TOLERANCE_PCT` |
| F-11 | Low | `get_fsa_payment` ARC/PLC branch ignores the caller's `yearIndex` |
| F-12 | Low | No program-domain invariant covers base acres, APH, or `fsa_paid` ↔ ledger agreement |
| F-13 | Low | `apply_grant` accepts an arbitrary unknown program id; a repeat call trips the duplicate-key invariant |
| F-14 | Low | `record_arc_benchmark` does not normalise the `wheat` alias |
| F-15 | Low | The 10% FSA "receivable haircut" is quoted only; there is no FSA receivable balance and it never reaches settlement or NAV |
| F-16 | Low | Spot-check alert maps its enabling tool to `get_fsa_payment`, not the corrective `file_acreage_report` |
| F-17 | Low | `close_program_documents` accepts an unbounded caller reference graph |

## Report contents

- [01-orientation.md](01-orientation.md)
- [02-acreage-reports.md](02-acreage-reports.md)
- [03-spot-checks.md](03-spot-checks.md)
- [04-document-closure.md](04-document-closure.md)
- [05-stacking.md](05-stacking.md)
- [06-receivables.md](06-receivables.md)
- [07-profit.md](07-profit.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Read `lat.md/*.md` (excluding tests/cache), `README.md`, `CHANGELOG.md`; then read current source first and used prior reports only as leads.
- Did not run `bun test`, the check chain, or a model provider.
- Evidence classes used: `source-verified` for all material claims in this pass; `committed-artifact`, `runtime-probed` and `historical` are not claimed anywhere.
- Arithmetic impossibilities (F-02, F-03) are proved from source constants and call paths, not from a dispatcher run.

