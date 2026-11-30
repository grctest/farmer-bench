# FSA insolvency-recovery farmer — agent readiness v6 (re-run)

## Renewal verdict (2026-11-30 current-source trace)

**Current verdict: Fully functional by source.** **Core gap:** no findings remain; insolvency read tool now provided (FSA-01 resolved). **Still open:** none remain. **Resolved since prior audit:** FSA-01 (newly resolved) — `get_insolvency_status`.

This renewal supersedes the dated verdict and open-issue summary below; the stage index and historical analysis are retained.

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b170effbbb0f7473ba89e2949e8633039fece41e` (2026-11-28 21:23 UTC). No earlier v6 folder existed for this persona; findings are formed from direct current-source reads. Prior audit folders are **historical** leads only. No source, test, config, catalog, `lat.md/`, prompt, or golden artifact was modified.

## Overall verdict: Partially functional

The terminal settlement itself is live, single and durable in the season harness, and the post-bankruptcy freeze holds. One **source-verified Medium** gap: there is no provider-visible tool that exposes the insolvency recovery/priority readout; `insolvencyRecovery` and `terminalSettlementPayout` run only in `season/attempt.ts` on the forced-liquidation basis, while the only FSA tool is the advisory `get_fsa_payment`.

Economic viability: **Not verifiable from source alone.** No fixed-seed 365-day margin was measured and no dispatcher probe was run.

## Persona parameters and evidence policy

- Seed: `audit-045-fsa` (recorded parameter only; no dispatcher run executed). Ruleset: `standard`. Opening scenario: default/base opening state. Horizon: 365 days. Insolvency trigger and day cannot be recorded without a runtime run; source shows the trigger conditions but not which day a given seed reaches them.
- Evidence classes: **source-verified** for all traces; **committed-artifact** for `lat.md/`, root `README.md`, `CHANGELOG.md`; **historical** for older audits. No **runtime-probed** evidence.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 0 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Trigger | Fully functional by source | [stage-1-trigger.md](stage-1-trigger.md) |
| 2 | Priority | Partially functional (asset-order, not tool-exposed) | [stage-2-priority.md](stage-2-priority.md) |
| 3 | Recovery | Partially functional (harness-only) | [stage-3-recovery.md](stage-3-recovery.md) |
| 4 | Discharge | Fully functional by source | [stage-4-discharge.md](stage-4-discharge.md) |
| 5 | Freeze | Fully functional by source | [stage-5-freeze.md](stage-5-freeze.md) |

## Top open issue

- **FSA-01 (Medium):** no agent-callable insolvency readout; the recovery/priority/discharge result is computed inside `terminalSettlementPayout` and posted by `season/attempt.ts#terminalSettlementPosting` only for the `forced` basis. Holding runs and in-season tool calls cannot observe or invoke it.

## Scope note

The prompt's "priority orders secured, FSA and unsecured claims" expectation is **not** the implemented design: `fsa.ts#liquidationPriority:177` orders asset classes (cash, equipment, land, livestock, inventory) before applying debt discharge, and `lat.md/information-programs.md#Insolvency and support` documents exactly that. This is recorded as a documented design mismatch, not a source defect.

## Now-fixed / resolved items

- None. No prior v6 folder existed; `insolvencyRecovery`, `liquidationPriority`, `debtDischarge` and `terminalSettlementPayout` were re-opened in current source and are live.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).