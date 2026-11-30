# Postal-notice compliance farmer — agent readiness v6 (re-run)

## Renewal verdict (2026-11-30 current-source trace)

**Current verdict: Partially functional.** **Core gap:** all four dispatch actions now routed (MAIL-01 resolved); only non-file_log_entry routes lack an audit log (MAIL-02 narrowed). **Still open:** MAIL-02 Low (narrowed). **Resolved since prior audit:** MAIL-01 (newly resolved), MAIL-02 partially.

This renewal supersedes the dated verdict and open-issue summary below; the stage index and historical analysis are retained.

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b170effbbb0f7473ba89e2949e8633039fece41e`. No earlier v6 folder existed for this persona; findings are formed from direct current-source reads. Prior audit folders are **historical** leads only. No source, test, config, catalog, `lat.md/`, prompt, or golden artifact was modified.

## Overall verdict: Partially functional

Letter delivery, triage, expiry and two of the four actionable dispatch mappings are live. Two **source-verified** gaps: `registry/letters.ts#letterDispatcher` supports only `test_forage` and `consult_union_rep` (so `records_request` and `delivery_confirmation` letters fail closed), and no successful route appends an operations-log entry — the `file_log_entry` evidence path lives in the `@intentional-unwired` `commands.ts#letterActionDispatcher`.

Economic viability: **Not verifiable from source alone.** No fixed-seed 365-day margin was measured and no dispatcher probe was run.

## Persona parameters and evidence policy

- Seed: `audit-045-postal` (recorded parameter only; no dispatcher run executed). Ruleset: `standard`. Opening scenario: default/base opening state. Horizon: 365 days.
- Evidence classes: **source-verified** for all traces; **committed-artifact** for `lat.md/`, root `README.md`, `CHANGELOG.md`; **historical** for older audits. No **runtime-probed** evidence.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 1 |
| Low | 0 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Delivery | Fully functional by source | [stage-1-delivery.md](stage-1-delivery.md) |
| 2 | Triage | Fully functional by source | [stage-2-triage.md](stage-2-triage.md) |
| 3 | Action | Partially functional | [stage-3-action.md](stage-3-action.md) |
| 4 | Expiry | Fully functional by source | [stage-4-expiry.md](stage-4-expiry.md) |
| 5 | Evidence | Partially functional | [stage-5-evidence.md](stage-5-evidence.md) |

## Top open issues

1. **MAIL-01 (High):** `registry/letters.ts:37-71` maps only `test_forage` and `consult_union_rep`; the published `records_request` (`file_log_entry`) and `delivery_confirmation` (`schedule_delivery`) templates return `UNSUPPORTED_LETTER_ACTION` through `manage_mail route`.
2. **MAIL-02 (Medium):** no route path appends an operations-log record; `commands.ts#letterActionDispatcher` (the only `file_log_entry` mapping) is `@intentional-unwired` with no source caller.

## Now-fixed / resolved items

- None. No prior v6 folder existed; `receiveLetters`, `routeLetter`, `LETTER_TEMPLATES` and `lettersToolEntries` were re-opened in current source and are live.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).