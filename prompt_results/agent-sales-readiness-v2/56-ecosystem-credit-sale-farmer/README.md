# 56 - The ecosystem-credit-sale farmer (re-run)

Audit of the ecosystem-credit lens: evidence-gated verification, payment, clawback, expiry, two settlement paths and a scored NAV bucket, played as a full 365-day season through the public tool surface.

Evidence labels: **source-verified** (file/symbol with a live-caller chain), **pure-function probe** (a single `bun -e` import of the engine module; no simulation, no seed involved), **dispatcher probe** (fixed-seed session). No `--seed 1` dispatcher run was executed in this re-run because the operator forbids test/simulation runs for compute reasons; every finding below rests on source evidence, and two calendar/valuation claims were additionally checked with pure-function probes.

## Verdict

**Works in part.** The manual credit-sale loop is real end-to-end: enroll on a 40-acre field, file the practice evidence, verify through `verifyEcosystemCreditsFromState`, settle through `settle_ecosystem_credits` into cash/other income, with the verified-but-unsold value carried in a scored `ecosystemCredits` NAV bucket and an early exit priced through `cancel_ecosystem_enrollment`.

The automatic half of the lens does not work in a 365-day attempt. A one-year contract enrolled on day D ends on day D of year 1 (`addYears` keeps the day), and the attempt never runs a Night tick in year 1 (`clock.ts#advancePhase` rolls the year only after day 365; `attempt.ts` loops while absolute day < 365). Both auto-settlement call sites (`expireEcosystemRecordsForState` and `advanceFinancialLifecycles`) are therefore unreachable in-season, so the "two paths" comparison collapses to the manual path, and the one-season contract option does not make settlement-at-expiry reachable as the docs and comments claim.

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | partial - records visible, program terms not |
| 2 Evidence gate | [stage-2-evidence-gate.md](stage-2-evidence-gate.md) | works, with self-attestation and terminal rejection |
| 3 Payment | [stage-3-payment.md](stage-3-payment.md) | works - manual cash posting |
| 4 Two paths | [stage-4-two-paths.md](stage-4-two-paths.md) | broken - auto path unreachable in-season |
| 5 Clawback | [stage-5-clawback.md](stage-5-clawback.md) | works, clawback over-priced |
| 6 Expiry | [stage-6-expiry.md](stage-6-expiry.md) | broken - inert in a 365-day season |
| 7 NAV visibility | [stage-7-nav-visibility.md](stage-7-nav-visibility.md) | works - bucket is scored; named helper is not the production authority |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | partial - cash only by manual sale |

Findings: [findings-and-fixes.md](findings-and-fixes.md) (17 findings: 3 High, 9 Medium, 5 Low).

## Re-run note

The previous pass in this folder concluded that expiry "works" with an economic effect. This re-run re-checks the calendar reachability with a pure-function probe: a record enrolled on year 0 day 1 ends year 1 day 1, `ecosystemRecordExpired` is `false` at year 0 day 365 and `true` only at year 1 day 1. Since a standard attempt stops at absolute day 365, the expiry/settlement branches are dead in-season and only become reachable in multi-year attempts.

## Key source anchors

- `src/farmbench/engine/ecosystem-markets.ts` - enrollment, verification, settlement, clawback, expiry, NAV helpers.
- `src/farmbench/tools/registry/advanced-systems.ts` - `get_ecosystem_markets`, `enroll_ecosystem_market`, `verify_ecosystem_credits`, `settle_ecosystem_credits`.
- `src/farmbench/tools/registry/programs.ts` - `enroll_ecosystem_market_season`, `cancel_ecosystem_enrollment`.
- `src/farmbench/engine/financial-lifecycle.ts` - automatic expiry/settlement path.
- `src/farmbench/engine/scoring.ts` - `ecosystemCredits` NAV bucket and haircuts.
