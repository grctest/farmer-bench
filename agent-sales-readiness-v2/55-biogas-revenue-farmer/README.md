# The biogas-revenue farmer — agentic readiness audit (v2)

This original v2 audit asks whether an agent can build a herd/power-gated digester, route manure into it, collect annual biogas revenue, realize the resale share on disposal and return digestate to soil over a 365-day season through the public tool surface. Every mechanic was re-derived from current source; v1 was used only as a gap checklist. No live model provider was invoked.

## Scope and method

- Grounded in root `README.md` and non-test docs: [[lat.md/enterprise-economics#Diversified enterprises]], [[lat.md/environmental-systems#Manure storage and valorization]], [[lat.md/land-water#Farm utilities]], plus core [[lat.md/validity]], [[lat.md/validity-evidence#Baselines]], [[lat.md/marketing-channels]], [[lat.md/events-markets#Markets and prices]], [[lat.md/catalog-domains]], [[lat.md/tool-catalog#Tool catalog#Markets and logistics]], [[lat.md/tool-domains#Result codes]], [[lat.md/agent-readiness#Sales and valuation prompts]], [[lat.md/simulation#Phase clock]]. Test/cache, `plans/` and `deferred/` docs were excluded.
- Traced every section-4 symbol to definition and all callers in `src/` and `tests/`: `buildDigester`, `settleBiogasRevenue`, `applyDigestate`, `DIVERSIFIED_RESALE_SHARE`, `powerAvailable`, `diversificationToolEntries`, plus the digestate inventory seam, disposal proceeds, power gate, schema fallbacks and the committed `energy_biogas_ecosystem_credits` scenario.
- The fixed-seed probe could not be reproduced (EIO on `bun`/`cli.ts`); no result was fabricated. Evidence is source-verified plus `docs/reference/scripted-year-baseline.json`; the limitation is F-10.

## Verdict

**Partially ready.** Most v1 blockers are genuinely fixed: digester capital is rebalanced to a one-season NAV gain, biogas cash and a digestate inventory lot settle through the ledger, digestate application is bounded/idempotent with a real soil effect, and the resale share is realized as cash on `retire_enterprise`. The most important remaining gap is that **biogas revenue is a flat 1,000,000c payout independent of herd size** — only the digestate coproduct scales with head — and the herd/power gates are weak: `powerAvailable` is true by default and the digester opportunity's availability predicate accepts a field-only farm. No runtime scenario tests the build gate, digestate or price rejection.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Digester counts are observable; revenue terms and a truthful power gate are not. |
| 2. Build gate | [stage-2-build-gate.md](stage-2-build-gate.md) | Herd ≥100 and power gates are real in state, but power is vacuous by default. |
| 3. Feedstock | [stage-3-feedstock.md](stage-3-feedstock.md) | Digestate is minted from herd at settlement and consumed on application; biogas cash is flat. |
| 4. Revenue | [stage-4-revenue.md](stage-4-revenue.md) | Flat annual cash plus a herd-scaled inventory coproduct, both balanced. |
| 5. Resale share | [stage-5-resale-share.md](stage-5-resale-share.md) | 60% resale is now realized as cash on digester disposal. |
| 6. Digestate | [stage-6-digestate.md](stage-6-digestate.md) | Bounded, idempotent, consumes inventory and changes soil N/residue. |
| 7. Tools and price | [stage-7-tools-and-price.md](stage-7-tools-and-price.md) | Tools registered/reachable; no price arg exists, but ignored args are not echoed. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Biogas scenario commits real cash; gates, digestate and price rejection untested. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-10 with exact file/symbol fixes and fix order. |

## Cross-cutting facts

- Rebalanced economics (`src/farmbench/engine/diversified-enterprises.ts:266-273`): `DIGESTER_CAPITAL_CENTS = 2,000,000`, `DIGESTER_ANNUAL_REVENUE_CENTS = 1,000,000`, `DIVERSIFIED_RESALE_SHARE = 0.6`, `DIGESTATE_KG_PER_HEAD_PER_SEASON = 10`, `DIGESTATE_VALUE_CENTS_PER_KG = 2`. `digesterNavDeltaCents()` (`:826-833`) = +200,000 for one season. [[lat.md/enterprise-economics#Diversified enterprises]]
- `buildDigester` (`:835-924`) gates on herd ≥ `DIGESTER_MIN_HEAD = 100` (`:249-250`) and `powerAvailable(state)` (`:853-863`), charges capital, appends a `DigesterState` and a structure with resale 60% of capital. [[lat.md/environmental-systems#Manure storage and valorization]]
- `settleBiogasRevenue` (`:926-1010`) posts flat annual cash to `cash`/`other_income`, mints a digestate inventory lot valued `max(1, head × 10) × 2` cents and books the coproduct to `inventory`/`other_income`; once-per-year stamp at `:940-942`.
- `applyDigestate` (`:1012-1122`) requires an existing lot, rejects same-year/day repeat (`ALREADY_APPLIED`, `:1031-1045`), consumes at most `max(1, round(acres))` kg via `consumeInventoryQuantity` (`:1046-1069`), applies `nitrogenKgHa = max(1, round(appliedKg × 0.075))` through `applyNutrients` plus residue (`:1090-1098`), and writes `lastDigestateDay/YearIndex`.
- `DIVERSIFIED_RESALE_SHARE` reaches cash through `diversifiedDisposalProceedsCents` (`:357-370`) called by `retire_enterprise target='digester'` (`src/farmbench/tools/registry/diversification.ts:501-554`), which posts cash/other_income and removes the structure and record.
- `powerAvailable` returns `true` when no power seam exists (`src/farmbench/engine/power-system.ts:95-103`); the canonical opening has none, so the digester power gate passes vacuously.
- `diversificationToolEntries` (`diversification.ts:38`) is spread into the registry at `src/farmbench/tools/registry.ts:172`; build/settle/apply are orders 133/134/135 (`:245-323`).
- `docs/reference/scripted-year-baseline.json` mechanic scenario `energy_biogas_ecosystem_credits` (seed 1) calls `settle_ecosystem_credits`, `build_digester`, `settle_biogas_revenue`, records profit +204,150 and `targetValueFlowCents` 1,003,150, `ledgerBalanced: true`; it does **not** call `apply_digestate` or `retire_enterprise`.

## Verdict details and probe

The single fixed-seed probe attempt failed with `EIO reading ".../src/farmbench/cli.ts"` and `Input/output error` on the Bun binary; further attempts were not reproducible. No runtime number is claimed from a probe; the committed baseline is used as reproducibility evidence only.
