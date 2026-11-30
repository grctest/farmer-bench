# Non-crop-asset-insurance farmer — agent readiness v6 (re-run)

## Renewal verdict (2026-11-30 current-source trace)

**Current verdict: Partially functional.** **Core gap:** claim notice clock now state-derived (INS-01 resolved); underwriter inspection still uncalled (INS-02). **Still open:** INS-02 High. **Resolved since prior audit:** INS-01 (newly resolved), indemnityCentsFromPolicy Night caller.

This renewal supersedes the dated verdict and open-issue summary below; the stage index and historical analysis are retained.

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b170effbbb0f7473ba89e2949e8633039fece41e` (2026-11-28 21:23 UTC). No earlier v6 folder existed for this persona; findings are formed from direct current-source reads. Prior audit folders are **historical** leads only. No source, test, config, catalog, `lat.md/`, prompt, or golden artifact was modified.

## Overall verdict: Partially functional

Policy purchase, coinsurance payout, lapse handling and single indemnity posting are live. Two **source-verified** gaps: `underwriterInspection` has no live caller (no inspection gate exists), and the claim notice clock uses a caller-supplied `lossDay` instead of the state-derived loss day, so a late claim can pass the 30-day window.

Economic viability: **Not verifiable from source alone.** No fixed-seed 365-day margin was measured and no dispatcher probe was run.

## Persona parameters and evidence policy

- Seed: `audit-045-noncrop` (recorded parameter only; no dispatcher run executed). Ruleset: `standard`. Opening scenario: default/base opening state. Horizon: 365 days.
- Evidence classes: **source-verified** for all traces; **committed-artifact** for `lat.md/`, root `README.md`, `CHANGELOG.md`; **historical** for older audits. No **runtime-probed** evidence.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 |
| Medium | 0 |
| Low | 0 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Policy authority | Fully functional by source | [stage-1-policy-authority.md](stage-1-policy-authority.md) |
| 2 | Inspection | Not functional (dead helper) | [stage-2-inspection.md](stage-2-inspection.md) |
| 3 | Loss | Fully functional by source | [stage-3-loss.md](stage-3-loss.md) |
| 4 | Claim | Partially functional | [stage-4-claim.md](stage-4-claim.md) |
| 5 | Lapse | Fully functional by source | [stage-5-lapse.md](stage-5-lapse.md) |

## Top open issues

1. **INS-01 (High):** `registry/insurance.ts:990` takes `lossDay` from the caller and feeds it to `claimNoticeMet`; `reportedDay` is forced to `currentDay`, so naming `lossDay = currentDay` always satisfies the 30-day window even for an old, state-derived loss.
2. **INS-02 (High):** `non-crop-insurance.ts#underwriterInspection:264` has no live caller in `src/` (only a public re-export and a unit test); the advertised upkeep/records inspection gate and its exclusions never affect coverage or premium.

## Now-fixed / resolved items

- None. No prior v6 folder existed; `coinsurancePayoutCents`, `claimNoticeMet`, `nonCropLapsedYear` and the claim ledger path were re-opened and are live (except the notice-day issue above).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).