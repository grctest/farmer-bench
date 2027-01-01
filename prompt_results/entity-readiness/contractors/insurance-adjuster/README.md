# The insurance adjuster — FarmBench individual-entity audit

Audit of the `insurance_adjuster` claim relationship against `prompts/plan-prompt/contractors-18-insurance-adjuster.md`. Re-derived from current source on 2026-12-28.

## Final verdict after implementation (2026-12-31)

**Fully functional** — every defect identified by the original audit (one Critical, three High, five Medium, six Low) has been implemented and verified in the current tree. The renewed-policy year-2 claim passes the insurance invariant, the 60-day appeal traverses the year boundary, the 72-hour notice clock is pinned to state-dated losses, indemnity measures the insured unit, the documented cancel/renew calls validate, the remaining schema/observation/deadline/alert gaps are closed, and no finding is left blocked or as follow-up work. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status) for per-finding status and test evidence, and [verification.md](verification.md) for the exact commands run.

- **Technical support:** all finding states are implemented and verified; scoped regression suite 17/17 passing.
- **Economic result:** the accounting and settlement mechanics are verified by tests; a fixed-seed provider-level economics probe remains outside this pass (not required by the findings).

The pre-fix audit snapshot below is preserved as original evidence.

## Overall verdict (pre-fix audit snapshot, 2026-12-28)

**Partially functional** — the crop/non-crop insurance surface is real, state-driven and most of the claim loop is wired end to end (enrollment → 72-hour report → 7-day hold → year-end indemnity → ledger/NAV; prevented-planting event gate and Night payment; non-crop incident/event claim payment). Five material gaps prevent "fully functional": a year-2 renewal-then-claim sequence produces state that fails the insurance invariant, the 60-day appeal path is unreachable after the year roll, the 72-hour notice clock can be backdated, indemnity averages yield over all planted acres rather than insured acres, and the `enroll_insurance` cancel/renew call is rejected by the schema without an unrelated `crop` argument.

- **Technical support:** wired but incomplete (one Critical, three High, five Medium, six Low — see [findings-and-fixes.md](findings-and-fixes.md)).
- **Economic result:** **not verified**. No fixed-seed public-dispatcher or provider probe was run; any arithmetic in this report is source-derived only.

## Audit frame (fixed and recorded)

- Seed (proposed for any follow-up probe): `insurance-adjuster-audit-2026-12-28`.
- Ruleset: `realism_v1` defaults (`src/farmbench/engine/run-config.ts:236`).
- Opening scenario: canonical `standard` (`CANONICAL_OPENING_ID = 'standard'`, `src/farmbench/engine/state/opening-scenarios.ts:23`); 1 field `F-001` of 40 acres, cash 10,000,000¢, no policies, no events.
- Horizon: 365 days (yearIndex 0, days 1–365, 1,460 ticks).
- Evidence classes: `source-verified` for every claim in this report; three **handler-level** sanity calls (not dispatcher, not provider) were used only to corroborate findings C-1, M-1 and M-2 and are called out where used. No `runtime-probed` claim is made.

## Method

- Read-only audit. No file under `src/`, `tests/`, catalog, config or `lat.md/` was modified.
- Read the non-test `lat.md/` docs, root `README.md`, `CHANGELOG.md` and the current source under `src/farmbench/engine/{insurance-engine,non-crop-insurance,tick,ledger,scoring,observe,observe-alerts,observe-views}.ts`, `src/farmbench/engine/finance/{insurance-night,lending-night}.ts`, `src/farmbench/engine/state/{invariants,invariants-insurance}.ts`, `src/farmbench/tools/registry/{insurance,observe,programs,finance}.ts`, `src/farmbench/tools/registry.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/runner/{dispatcher,tool-validation}.ts` and `src/farmbench/engine/calibrated-finance.ts`.
- Traced registry → schema → availability → handler → engine mutation → Night → observation/alert → ledger/scoring → invariants for each stage.
- Did **not** run `bun test`, the full check chain, a live model provider, or a public-dispatcher probe (not authorized).

## Report contents

- [verification.md](verification.md) — anchor, schema and path verification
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
| 1 | Identity, service ID, discovery | Fully functional (descriptor + nine tools exposed once) |
| 2 | What it does vs what it records | Partially functional (settles, but appeal is unreachable) |
| 3 | Best time to engage | Partially functional (72-hour gate is backdatable) |
| 4 | Worst time / deadline consequences | Partially functional (late/blocked codes real, appeal dead) |
| 5 | Booking, lead time, capacity | Partially functional (renew/cancel schema rejects documented calls) |
| 6 | Pricing and reputation | Partially functional (yield averaged over all planted acres) |
| 7 | Service quality and gates | Partially functional (appeal outcomes not reachable in a real run) |
| 8 | Cancellation, penalties, failure modes | Partially functional (cancel path schema-blocked) |
| 9 | Interaction with other domains | Fully functional (no hidden labour/field/inventory coupling) |
| 10 | Settlement, ledger, NAV | Fully functional (single post, cash/NAV same tick) |
| 11 | Standing and reputation | Fully functional (explicitly standing-neutral) |
| 12 | Profit and repeatability | Partially functional (year-2 renewal claim breaks); economics not verified |
| 13 | Invariants, guard paths, 365-day durability | Partially functional (invariant breach on year-2 claim) |

