# Welfare-premium farmer — agent readiness v6

## Overall verdict

**Partially functional.** Welfare scoring, care ledgers, housing/stocking, husbandry, gentle transport and premium settlement are live through the public surface. The dated Critical finding that `husbandry_task task=feed` minted NAV is **closed**: care feed is now inventory-backed and posts a balanced ledger entry. Residual debt is a duplicated welfare floor constant, a health-proxy welfare score at processor pickup, a stale header comment, and the absence of a real welfare-premium counterfactual. Economic viability is **not verifiable**.

- Technical support: Partial — premium gates and care ledgers are wired; buyer-floor authority is duplicated.
- Economic result: Not verifiable — no runtime probe; the committed welfare lens is a price-setting proxy.

## Scope

Welfare-certified seller meeting standards, humane stocking, gentle transport and documented husbandry over 365 days. Out of scope: ration formulation, index breeding, disease treatment, price timing (prompt section 5).

## Method and evidence

Read the prompt in full, non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, then current source; traced registry → schemas → dispatcher → handlers → engine → Night → observation → ledger/scoring → invariants. Dated reports preserved finding IDs only. **No tests, check chain, CLI run, dispatcher probe or live provider was executed**; runtime behavior is **not re-probed**.

Recorded context (not probed): seed example `1`; ruleset `standard` (and `realism_v1` noted); default opening scenario; horizon 365 days / 1,460 ticks.

Evidence labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed** (none in this audit).

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 0 |
| Low | 3 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Fully functional (technical) | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Care ledgers | Fully functional (technical) | [stage-2-care-ledgers.md](stage-2-care-ledgers.md) |
| 3 Housing and stocking | Fully functional (technical) | [stage-3-housing-stocking.md](stage-3-housing-stocking.md) |
| 4 Husbandry | Fully functional (technical) | [stage-4-husbandry.md](stage-4-husbandry.md) |
| 5 Transport | Partially functional | [stage-5-transport.md](stage-5-transport.md) |
| 6 Premium settlement | Partially functional | [stage-6-premium-settlement.md](stage-6-premium-settlement.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **WP-02 (High, design):** no real welfare-premium counterfactual. The committed `24-welfare-premium-farmer` lens is a `marketLens` setting `market.corn premium` 555 vs 300 and reading cash, so it prices a premium by fiat rather than through `welfareBand`/`farmMeetsWelfareStandard`.
- **WP-03 (Low):** `PROCESSOR_WELFARE_MINIMUM = 50` is declared locally in `livestock-health.ts:289` while the canonical floor is `WELFARE_MINIMUM_STANDARD` via `livestock-processing.ts:276`; both are 50 today but can drift.
- **WP-04 (Low):** `processorPickupOutcome` receives the average `healthPct` of species herds rather than `herdWelfare(...).score` (`src/farmbench/engine/livestock.ts:622-635`).
- **WP-05 (Low):** stale header comment in `housing-grazing.ts:2-7` claims no tick/tool callers for grazing/stocking helpers, contradicted by live callers in `livestock-tick.ts:958-970` and `livestock-reserves.ts:361`.

## Closed since the dated prior report (source-verified)

- WP-01 (Critical): `creditCareReserves` now backs feed with an inventory lot, removes proportional quantity/value, and posts a balanced `feed`/`inventory` ledger entry (`src/farmbench/engine/care.ts:456-520`); `husbandry_task` validates a kg ration lot before crediting (`src/farmbench/tools/registry/animal-care.ts:456-507`).

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
