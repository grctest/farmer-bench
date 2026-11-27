# Lender-covenant and collateral farmer — agent readiness v6

## Overall verdict

**Partially functional.** Lender status, covenant checks, collateral pledges/liens, package filing, review windows and distress tools are registered and wired to state and ledger in current source. The headline guarantee mechanic remains a read-only calculator, the denial screen is reported but does not gate approval, and scoring is explicitly lien-agnostic. Economic viability is **not verifiable** in a source-only audit.

- Technical support: Partial — the bankability loop is live, with an unwired guarantee mutation and advisory-only economics.
- Economic result: Not verifiable — no fixed-seed run executed; committed artifacts show seed 1 unprofitable and no bankability reward in NAV.

## Scope

One narrow strategy: a covenant keeper managing credit access — lender tests, collateral pledge/release, review windows and guarantees — over 365 days through the public surface. Out of scope: daily cash positioning, production depth, marketing, home life (prompt section 5).

## Method and evidence

Read the assigned prompt in full, non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, then current source. Traced registry → schemas → dispatcher → handlers → engine → Night → observation → ledger/scoring → invariants. Prior v4 material used only as leads after current-source analysis. No tests, check chain, CLI commands, scripts, probes or live providers were run.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 |
| Medium | 1 |
| Low | 1 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Covenant tests | Partially functional | [stage-2-covenant-tests.md](stage-2-covenant-tests.md) |
| 3 Collateral | Partially functional | [stage-3-collateral.md](stage-3-collateral.md) |
| 4 Review windows | Partially functional | [stage-4-review-windows.md](stage-4-review-windows.md) |
| 5 Guarantees | Not functional (core mechanic) | [stage-5-guarantees.md](stage-5-guarantees.md) |
| 6 Distress interaction | Partially functional | [stage-6-distress-interaction.md](stage-6-distress-interaction.md) |
| 7 Credit access | Not verifiable | [stage-7-credit-access.md](stage-7-credit-access.md) |

## Top open issues

- **LC-6 (High):** `guaranteePricingCents` in `src/farmbench/engine/lender.ts:818` is a read-only quote with no tool/Night mutation that posts a fee, discount or unlocks credit.
- **LC-10 (Medium):** `commercialDenialReason` is computed/reported in `src/farmbench/tools/registry/finance-credit.ts:175` but approval gates on a separate recorded-denial flag in `src/farmbench/engine/credit.ts:226,545`.
- **LC-16 (Low):** `src/farmbench/engine/scoring.ts:14` explicitly keeps scoring lien-agnostic.

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
