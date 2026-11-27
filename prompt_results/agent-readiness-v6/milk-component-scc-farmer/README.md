# Milk-component and SCC farmer — agent readiness v6

## Overall verdict

**Partially functional.** Lactation, component derivation, SCC pricing, tank cooling, collection and sale are live and settle cash through state-derived quality. The premium-milk strategy is weakened because SCC diagnostics only record a number and trust caller skill, collection accepts a caller-supplied tank temperature, and diagnostics can be repeated without a due check. Economic viability is **not verifiable** from source alone.

- Technical support: Partial — quality-to-price chain is wired; diagnostic/consumer and gate-parity seams are weak.
- Economic result: Not verifiable — no fixed-seed run executed; committed artifacts carry no component/SCC band.

## Scope

One narrow strategy: a milk-quality specialist managing lactation and dry-off, testing SCC, protecting the cold chain and selling component-priced milk over 365 days. Out of scope: genetics, ration formulation, dairy processing and direct marketing (prompt section 5).

## Method and evidence

Read `prompts/71-milk-component-scc-farmer.md` in full, non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, then current source. Traced registry → schema/fallbacks → dispatcher → handlers → engine → Night → observation → ledger/scoring → invariants. Prior reports used only as leads after current-source analysis. No tests, check chain, CLI commands, scripts, runtime probes or live providers were run.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 2 |
| Low | 2 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Lactation | Partially functional | [stage-2-lactation.md](stage-2-lactation.md) |
| 3 Components | Partially functional | [stage-3-components.md](stage-3-components.md) |
| 4 SCC | Partially functional | [stage-4-scc.md](stage-4-scc.md) |
| 5 Cold chain | Partially functional | [stage-5-cold-chain.md](stage-5-cold-chain.md) |
| 6 Sale | Partially functional | [stage-6-sale.md](stage-6-sale.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **MC-01 (High):** `run_herd_diagnostic kind=scc` records a result but never updates `herd.scc` or treats mastitis, and `operatorSkill` defaults to 1 so the 0.6 floor never binds (`src/farmbench/tools/registry/herd-health.ts:67`).
- **MC-02 (Medium):** `manage_livestock action=collect product=milk` trusts caller `tankTempC` (`src/farmbench/tools/livestock/registry-livestock.ts:727-730`) while `sell_product` reads persisted tank truth.
- **MC-03 (Medium):** `runHealthDiagnostic` never checks `taskIsDue`, so SCC diagnostics can be repeated and recharged.
- **MC-04 (Low):** `lactationCurveFraction` has no live caller; the live path uses the Wood curve via `dailyMilkKg`.

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
