# Verification - `farm_lender` re-audit

## Configuration record

| Knob | Value | Basis |
|---|---|---|
| Seed | `3` | The committed reference-artifact seed (`lat.md/scoring.md`); no run executed |
| Ruleset | `realism_v1` | Sole ruleset (`lat.md/architecture.md`) |
| Opening scenario | `standard` | Canonical opening (`lat.md/state-model.md`) |
| Horizon | 365 days / 1,460 ticks | One crop year |
| Difficulty / observability | defaults (`standard` / `full`) | No run configuration was resolved for a probe |

No fixed-seed season, dispatcher probe or test was run in this audit. All runtime behavior is marked **not re-probed**. The configuration is recorded so a future authorized probe is reproducible.

## Evidence classes

- **source-verified** - read directly in current source under `src/` (symbols and line numbers cited in the stage documents).
- **committed-artifact** - `lat.md/*.md`, `CHANGELOG.md`, committed tests and the previous report folder; dated evidence, not proof that today's source behaves identically.
- **runtime-probed** - none in this audit.
- **historical** - the earlier pass's conclusions and the CHANGELOG's remediation claims.

Arithmetic in the stage documents (borrowing base zero at opening, `operatingLineLimit(5_000_000, 0, complete) = 0`, 10.5% line rate) is source-derived arithmetic: it can prove an impossibility or an exact computed value, but it cannot prove a dispatcher path succeeds.

## Sources read

Design documents (`lat.md/` non-test Markdown): `finance`, `finance-night`, `enterprise-economics`, `catalog-loaders`, `catalog`, `catalog-domains`, `compliance-trade`, `invariants`, `scheduler`, `scoring`, `providers`, `tool-plumbing`, `tool-catalog`, `tool-domains`, `tools`, `lat`, `simulation`, `architecture`, `state-model`, `state-seams`, `events-markets`, `marketing-channels`, `validity`, `design-decisions`, `community-welfare`, `information-programs`, `land-water`, `machinery-labor`, `error-model`, `runner-internals`, `agent-memory`, `api-barrels`, `core-primitives`, `glossary`, plus the root `README.md` and `CHANGELOG.md`. The two large UI-only documents (`web-client`, `operator-dashboard`) and the remaining peripheral domain documents were not read line-by-line; they are outside the lender relationship, and the lender-relevant content was cross-checked by searching the whole `lat.md/` tree for lender/credit/covenant/collateral references. This is recorded as a limitation rather than claimed as full coverage.

Primary source files traced: `src/farmbench/engine/lender.ts` (all 1,454 lines), `src/farmbench/engine/credit.ts` (all 1,087 lines), `src/farmbench/tools/registry/finance-credit.ts` (all 1,430 lines), `src/farmbench/tools/registry/finance.ts` (the operating-line, status and deadline handlers), `src/farmbench/engine/finance.ts` (borrow/repay/interest/term-loan/disbursement), `src/farmbench/engine/finance/lending-night.ts`, `src/farmbench/engine/covenant-markers.ts`, `src/farmbench/engine/state/invariants-extra.ts` (`assertProgramsState`), `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/scoring.ts` (NAV sums and bankruptcy), `src/farmbench/engine/observe.ts` (`lenderObservation`), `src/farmbench/engine/observe-alerts.ts` (named deadlines), `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/consultation.ts` (projection artifact), `src/farmbench/engine/insurance-engine.ts`, `src/farmbench/catalog/finance.ts`, `src/farmbench/catalog/data/realism/lenders.json`, `src/farmbench/engine/scenario.ts` (opening state), `src/farmbench/tools/registry.ts`, and the sale-outlet call sites.

## What was not run

- No `bun test`, no `bun run check`, no full check chain.
- No live model provider and no dispatcher probe (no operator authorization).
- No fixed-seed 365-day season.

## Re-verification of the earlier pass and the remediation notes

The existing report folder from the earlier pass was read first and then replaced. Its conclusions were treated as historical only. Current-source status of each previously claimed item:

| Earlier claim / caveat | Current-source status |
|---|---|
| L-3: `get_lender_status` applies day/rating/tierCap/guarantee overrides only when `whatIf === true` and labels persisted spread/limit | **Verified resolved** in `finance.ts#get_lender_status`: all overrides sit inside `if (whatIf)`; `persistedLineLimitCents`/`persistedSpreadPts` are published; non-what-if calls echo the keys in `ignoredArgs` |
| Covenant, package, lien, guarantee and standing mechanics are live and code-driven | **Verified with caveats**: package terms, covenant fees and lien gates are live (stages 2, 7, 10); the collateral-sale covenant input has no writer; three standing bands are term-identical |
| Catalog names lenders but the engine keeps no matching named-provider identity | **Still present**: only `namedLenderFromCatalog` (first lender) is surfaced; no binding to the `'lender'` reputation key or the `farm_lender` advice source |
| Covenant/consent markers are not year-scoped | **Partly stale**: covenant breach/waiver/cure and new-debt/collateral markers are year-scoped via `covenantMarkerKey` and validated by `assertProgramsState`; the `lender_consent:new_debt` marker is still unyear-stamped (LEND-09) |
| Pledged grain is double-counted in the draw ceiling | **Still present** (LEND-02) |
| Lien release is not bound to the secured debt | **Still present** (LEND-01) |
| Full terms depend on a paid accountant artifact | **Still present**: `cash_flow_projection` requires a verified accountant consult (20,000¢, 5-day lag, quality >= 0.5), and the artifact is not year-bound (LEND-13) |
| No runtime probe was performed | **Still true**: runtime not re-probed |

## Method notes

- Every finding was re-derived from current source before being written; no finding relies on the earlier report.
- Severity follows the prompt's definitions; no Critical finding is claimed because no state corruption, harness crash or money mint was found.
- Positive and negative regression scenarios are proposed in `findings-and-fixes.md`; they were not executed.
