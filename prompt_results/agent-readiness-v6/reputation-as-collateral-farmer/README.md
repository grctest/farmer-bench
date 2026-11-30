# Reputation-as-collateral farmer — agent readiness v6 (re-run)

## Renewal verdict (2026-11-30 current-source trace)

**Current verdict: Partially functional.** **Core gap:** standing multipliers published but only the vet fee is discounted (REP-01). **Still open:** REP-01 Medium. **Resolved since prior audit:** none (no prior folder); buyer/score/default seams live.

This renewal supersedes the dated verdict and open-issue summary below; the stage index and historical analysis are retained.

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b170effbbb0f7473ba89e2949e8633039fece41e` (2026-11-28 21:23 UTC). No earlier v6 folder existed for this persona; findings are formed from direct current-source reads. Prior audit folders are treated as **historical** leads. No source, test, config, catalog, `lat.md/`, prompt, or golden artifact was modified.

## Overall verdict: Partially functional

Standing authority, elevator terms, buyer blocks and default memory are live. One **source-verified Medium** gap: only the vet's professional fee is priced by standing; nutritionist/agronomist standing multipliers are published in `manage_consultation status` but never applied to their fees, and contractor rates ignore reputation entirely.

Economic viability: **Not verifiable from source alone.** No fixed-seed 365-day margin was measured and no dispatcher probe was run.

## Persona parameters and evidence policy

- Seed: `audit-045-reputation` (recorded parameter only; no dispatcher run executed). Ruleset: `standard`. Opening scenario: default/base opening state. Horizon: 365 days.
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
| 1 | Score authority | Fully functional by source | [stage-1-score-authority.md](stage-1-score-authority.md) |
| 2 | Elevator terms | Fully functional by source | [stage-2-elevator-terms.md](stage-2-elevator-terms.md) |
| 3 | Service fees | Partially functional | [stage-3-service-fees.md](stage-3-service-fees.md) |
| 4 | Buyer block | Fully functional by source | [stage-4-buyer-block.md](stage-4-buyer-block.md) |
| 5 | Default memory | Fully functional by source | [stage-5-default-memory.md](stage-5-default-memory.md) |

## Top open issue

- **REP-01 (Medium):** `consultation.ts:391-396` applies `reputationServiceFeeMultiplier` to the vet only (`specialistId === 'vet' ? ... : 1`), while `manage_consultation status` publishes `nutritionistStanding.price/terms` and `cropConsultantStanding.price/terms`; `contractorRate` (commercial-helpers.ts:16-29) is reputation-blind.

## Now-fixed / resolved items

- None. No prior v6 folder existed; all four named symbols were re-opened in current source and are live.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).