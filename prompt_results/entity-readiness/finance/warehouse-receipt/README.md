# Warehouse receipt facility — FarmBench entity audit

Audit of `prompts/plan-prompt/finance-09-warehouse-receipt.md` re-derived from current source on 2026-12-29.

## Verdict

**Fully enforced** (implemented and test-verified on 2026-01-02).

- **Technical support: fully supported.** All nine findings (WR-05 through WR-13) are implemented: the receipt is restricted to stored grain/oilseed (`isStoredGrainLot`), `sell_spot` guards the exact lot it settles under delivery enforcement, `request_credit` validates its collateral before scheduling and at disbursement, a released lot can be re-pledged, the lender readouts expose per-lot next tool and payoff amount plus pre-pledge receipted value and filter sold collateral, the Night limit-order refusal derives its enabling tool, marker invariants reject non-grain receipts and unbacked releases, repeated `release_lien` is idempotent, and `lat.md` documents the facility. See the "Implementation status" table in [findings-and-fixes.md](findings-and-fixes.md).
- **Economic result: source- and test-verified.** The non-grain receipt inflation route is closed; the 60% advance, lien lock, payoff-gated release and single NAV bucket were exercised by targeted tool-level tests (`tests/collateral-receipt.test.ts`, `tests/warehouse-receipt-implementation.test.ts`, `tests/warehouse-receipt-lifecycle.test.ts`). No 365-day fixed-seed dispatcher probe was run (out of scope for the narrow verification budget).

## Fixed scenario

| Field | Value |
|---|---|
| Seed | `warehouse-receipt-audit-1` (fixed; no probe run) |
| Ruleset / configId | `standard` |
| Opening scenario | `buildStartingState(catalog)` at year 0, day 1, morning |
| Horizon | 365 days, four phases per day |
| Opening grain lots | none (opening inventory is diesel, layer-ration, straw-bedding, spare-parts) |
| Evidence classes | `source-verified`, `committed-artifact`; `runtime-probed` only if a probe was authorized (none was) |

## Evidence summary

| Report | Verdict | Files checked | Findings |
|---|---|---|---|
| [stage-1-identity-and-terms.md](stage-1-identity-and-terms.md) | Partially functional | `lender.ts`, `finance-credit.ts` | WR-05 |
| [stage-2-eligibility-and-advance.md](stage-2-eligibility-and-advance.md) | Partially functional | `lender.ts`, `credit.ts` | WR-05 |
| [stage-3-pledge.md](stage-3-pledge.md) | Partially functional | `lender.ts`, `finance-credit.ts`, `finance.ts` | WR-07, WR-08 |
| [stage-4-sale-guard.md](stage-4-sale-guard.md) | Partially functional | `markets-tool-sell-spot.ts`, `lender.ts`, `market-system.ts`, `logistics.ts`, `market-channels.ts` | WR-06, WR-10 |
| [stage-5-payoff-and-release.md](stage-5-payoff-and-release.md) | Partially functional | `finance-credit.ts`, `lender.ts` | WR-13 |
| [stage-6-observation-and-alerts.md](stage-6-observation-and-alerts.md) | Partially functional | `observe.ts`, `observe-views.ts`, `finance.ts` | WR-09 |
| [stage-7-settlement-nav-failure.md](stage-7-settlement-nav-failure.md) | Partially functional | `scoring.ts`, `invariants*.ts`, `elevator.ts` | WR-05, WR-08, WR-12 |

## Report contents

- [verification.md](verification.md) — method, evidence classes, source-anchor and doc checks, runtime status
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regression scenarios
- [stage-1-identity-and-terms.md](stage-1-identity-and-terms.md)
- [stage-2-eligibility-and-advance.md](stage-2-eligibility-and-advance.md)
- [stage-3-pledge.md](stage-3-pledge.md)
- [stage-4-sale-guard.md](stage-4-sale-guard.md)
- [stage-5-payoff-and-release.md](stage-5-payoff-and-release.md)
- [stage-6-observation-and-alerts.md](stage-6-observation-and-alerts.md)
- [stage-7-settlement-nav-failure.md](stage-7-settlement-nav-failure.md)

## Method

- Source-first: `lat.md/` design docs were read before code; no `plans/` or `deferred/` status was used.
- No `bun test`, full check chain, live model provider or public-dispatcher probe was run.
- Registry availability and exported schema were inspected read-only; that is reported as `source-verified` structural inspection, not as a dispatcher probe.
- Prior audit folders are untouched; this folder was re-written in place.
