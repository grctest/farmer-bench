# The accountant — FarmBench individual-entity audit

Audit of the `accountant` paid specialist for
`prompts/plan-prompt/contractors-13-accountant.md`, re-derived from current
source on 2026-12-28.

## Verdict

**Fully functional** — all eleven findings from the 2026-12-28 source audit
are implemented and verified by targeted regression tests on 2026-12-31
(see findings-and-fixes.md "Implementation status" and verification.md
"Implementation re-verification").

- Technical support: the specialist identity, 20,000¢ fee, 5-day lag, Night
  reply resolution, single `professional_fees` debit and verified-projection
  lender gate are live in current source. The audit defects are fixed: the
  accountant writes only non-authoritative previews (`accountant_tax_preview:`,
  `accountant_election_recommendation:`) on the consultation record rather
  than raw `tax_filed:` / `tax_election:` markers (ACC-01/02), the lender gate
  enforces the 90-day freshness (ACC-03), finance advice names the
  consultation/lender path (ACC-04), projection content is persisted and
  readable (ACC-05), a cleared second opinion / low-quality re-ask recovers
  the advisor path (ACC-06), prepayments are state-derived (ACC-07), the
  projection admission helpers agree (ACC-08), insufficient funds names the
  enabling tool (ACC-09), tax deliverables are invariant-checked (ACC-10), and
  closed-ledger booking is a domain rejection (ACC-11).
- Economic result: the source-derived break-even analysis in section 12 is
  retained below. No fixed-seed 365-day profitability dispatcher probe was
  run; the technical surface is regression-tested, not a live-model run.

Original audit snapshot (2026-12-28, before the fixes): source-verified only;
no fixed-seed dispatcher probe was run. That snapshot flagged ACC-01..ACC-11,
all now closed as above.

## Audit setup (recorded for any source-derived arithmetic)

- Seed: `accountant-audit-seed` (used for reasoning only; no dispatcher run)
- Ruleset: `realism_v1`
- Opening scenario: `buildStartingState(loadCatalogBundle())` — 10,000,000¢
  opening cash, day 1 morning
- Horizon: 365 days / 1,460 ticks / 4 phases per day, year 0

## Evidence classes

- `source-verified` — read directly from current `src/`; used for every claim
  below.
- `committed-artifact` — existing test files and two-dec product files,
  referenced only as context (not proof of today's runtime).
- `runtime-probed` — none executed (no operator authorization).
- `historical` — none.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-identity-discovery.md](01-identity-discovery.md)
- [02-what-it-does.md](02-what-it-does.md)
- [03-best-time.md](03-best-time.md)
- [04-worst-time-lag.md](04-worst-time-lag.md)
- [05-booking-capacity.md](05-booking-capacity.md)
- [06-pricing-reputation.md](06-pricing-reputation.md)
- [07-service-quality-gates.md](07-service-quality-gates.md)
- [08-cancellation-penalties.md](08-cancellation-penalties.md)
- [09-interactions.md](09-interactions.md)
- [10-settlement-ledger-nav.md](10-settlement-ledger-nav.md)
- [11-standing-reputation.md](11-standing-reputation.md)
- [12-profit-repeatability.md](12-profit-repeatability.md)
- [13-invariants-durability.md](13-invariants-durability.md)

## Method

- Read `lat.md/providers.md`, `finance.md`, `finance-night.md`,
  `information-programs.md`, `compliance-trade.md`, `scheduler.md`,
  `scoring.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`,
  `tools.md`, `lat.md/lat.md`, plus root `README.md` and `CHANGELOG.md`.
- Traced `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` →
  `availableToolsForState` → `validateToolArgs` → handler →
  `postLedgerEntry` / `advanceConsultationNight` → `file_lender_package` →
  `buildObservation` → `assertStateInvariants` → `scoreFarmRun`.
- Did not run `bun test`, the full check chain, or a live provider.
- Did not modify `src/`, tests, catalogs, config or `lat.md/`.
