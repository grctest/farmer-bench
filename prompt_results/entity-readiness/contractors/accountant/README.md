# The accountant — FarmBench individual-entity audit

Audit of the `accountant` paid specialist for
`prompts/plan-prompt/contractors-13-accountant.md`, re-derived from current
source on 2026-12-28.

## Verdict

**Partially functional** — source-verified only; no fixed-seed dispatcher probe
was run (runtime behaviour is **not** re-probed).

- Technical support: the specialist identity, 20,000¢ fee, 5-day lag, Night
  reply resolution, single `professional_fees` debit and verified-projection
  lender gate are live in current source. Two source-verified defects invert
  the intended tax effect: the reply writes raw `tax_filed:` /
  `tax_election:` application markers that impersonate the real tax
  authorities, block `file_tax_return` / `set_tax_election`, and leave the
  year-end tax unassessed (ACC-01, ACC-02). The lender gate does not enforce
  the published 90-day advice freshness (ACC-03), and the ready-reply
  observation points finance advice at crop tools (ACC-04).
- Economic result: not runtime-probed. Source-derived: the 20,000¢ fee buys a
  projected document that is one of six required package documents; an
  incomplete package draws at 80% of the limit with +1 pt spread
  (`INCOMPLETE_PACKAGE_LIMIT_PCT`, `INCOMPLETE_PACKAGE_SPREAD_PTS`). Whether
  the fee pays for itself in a fixed-seed 365-day season is not established by
  this source-only pass.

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
