# The farm lender — FarmBench individual-entity audit

Audit of the `farm_lender` credit relationship against `prompts/plan-prompt/contractors-17-farm-lender.md`. Re-derived from current source on 2026-12-28.

## Overall verdict

**Fully functional (technical support; economic viability not runtime-verified).** Post-implementation (2026-12-31) every finding in [findings-and-fixes.md](findings-and-fixes.md) is either implemented and verified by a targeted regression test or verified as already fixed in the current tree; no finding is left partial or blocked. The original audit below (re-derived 2026-12-28) is preserved for history.

- **Technical support:** wired end to end — the four material gaps (year-0 complete package, sale-outlet lien bypass, post-filing collateral double-count, duplicate document corruption) are closed, and the remaining medium/low findings (covenant breach persistence, band pricing, discoverability, denial standing, stale payoff, day-275 rollover gate, doc drift) are fixed and covered. See the "Implementation status (2026-12-31)" section in [findings-and-fixes.md](findings-and-fixes.md).
- **Economic viability:** **not runtime-verified**. No fixed-seed 365-day dispatcher or provider probe was run; cost-of-credit arithmetic below is source-derived only.

### Original audit verdict (2026-12-28, preserved)

**Partially functional** — the core credit relationship is real, state-driven and mostly wired end to end (package → limit/spread, covenants → fee/step-up, pledge → lien release sale gate, guarantee pricing, ledger/NAV settlement). Four material gaps kept it from fully functional: full terms could not be reached in year 0, two sale outlets bypassed the lien gate, pledged collateral was double-counted in the draw ceiling after a post-filing pledge, and duplicate package document input corrupted state.

- **Technical support (at audit):** wired but incomplete (one Critical, three High, seven Medium, five Low; see [findings-and-fixes.md](findings-and-fixes.md)).
- **Economic viability:** **not verified**. No fixed-seed dispatcher or provider probe was run. The cost-of-credit arithmetic below is source-derived only.

## Audit frame (fixed and recorded)

- Seed: canonical `standard` opening (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`).
- Ruleset: `realism_v1` defaults.
- Opening scenario: canonical standard (yearIndex 0, day 1, morning); starting cash 10,000,000¢, operating line 5,000,000¢.
- Horizon: 365 days (yearIndex 0, days 1–365) for the benchmark season.
- Evidence classes: `source-verified` for every claim in this report; no `runtime-probed` claim was made. Two direct handler-level sanity invocations (not dispatcher, not provider) were used only to corroborate the duplicate-document and double-count source readings and are called out where used.

## Method

- Read-only audit. No `src/`, test, catalog, config or `lat.md/` file was modified.
- Read the non-test `lat.md/` docs, `README.md`, `CHANGELOG.md` and the current source under `src/farmbench/engine/{lender,credit,finance,ledger,scoring,observe,tick,reputation,covenant-markers}.ts`, `src/farmbench/engine/finance/lending-night.ts`, `src/farmbench/tools/registry/{finance,finance-credit}.ts`, `src/farmbench/tools/registry.ts` and the sale outlets.
- Traced registry → dispatch schema → availability → handler → engine mutation → Night/scoring → observation → invariants for each stage.
- Did **not** run `bun test`, the full check chain, a live model provider, or a public-dispatcher probe (not authorized).

## Report contents

- [verification.md](verification.md) — anchor and check verification
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regressions
- [01-identity-service-discovery.md](01-identity-service-discovery.md)
- [02-effects-vs-records.md](02-effects-vs-records.md)
- [03-best-time-window.md](03-best-time-window.md)
- [04-worst-time-window-consequences.md](04-worst-time-window-consequences.md)
- [05-booking-lead-time-capacity.md](05-booking-lead-time-capacity.md)
- [06-pricing-reputation.md](06-pricing-reputation.md)
- [07-service-quality-gates.md](07-service-quality-gates.md)
- [08-cancellation-penalties-failure-modes.md](08-cancellation-penalties-failure-modes.md)
- [09-cross-domain.md](09-cross-domain.md)
- [10-settlement-ledger-nav.md](10-settlement-ledger-nav.md)
- [11-standing-reputation.md](11-standing-reputation.md)
- [12-profit-repeatability.md](12-profit-repeatability.md)
- [13-invariants-guard-paths-durability.md](13-invariants-guard-paths-durability.md)

## One-line verdict per stage

| # | Stage | Verdict |
|---|---|---|
| 1 | Identity, service ID, discovery | Partially functional |
| 2 | Effects vs records | Fully functional (except lien gate outlet bypass, see 9) |
| 3 | Best time to engage | Partially functional (year-0 full terms unreachable) |
| 4 | Worst time / window consequences | Partially functional |
| 5 | Booking, lead time, capacity | Partially functional |
| 6 | Pricing and reputation | Partially functional |
| 7 | Service quality and gates | Partially functional |
| 8 | Cancellation, penalties, failure modes | Partially functional |
| 9 | Interaction with other domains | Partially functional |
| 10 | Settlement, ledger, NAV | Fully functional |
| 11 | Standing and reputation | Partially functional |
| 12 | Profit and repeatability | Not verifiable (source-only) |
| 13 | Invariants, guard paths, 365-day durability | Partially functional |
