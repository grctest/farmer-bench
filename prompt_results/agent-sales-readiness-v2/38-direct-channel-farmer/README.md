# The direct channel farmer — agentic readiness audit (v2, re-run)

Audited under one narrow lens: CSA/local/food-hub premiums that scale with standing under daily capacity, certification gates and packing labour. The agent lists direct channels, builds standing, sells to capacity, earns a certification gate and checks that labour reduced cash; a caller-supplied premium is expected to be rejected. Elevator hauling and forwards are out of scope.

## Grounding and evidence labels

- Non-test `lat.md/*.md` only (no `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`) plus root `README.md`; focus on `lat.md/marketing-channels.md#Direct channels`, `lat.md/compliance-trade.md`, `lat.md/community-welfare.md#Counterparty reputation`, `lat.md/catalog-domains.md`.
- **source-verified** = definition + live-caller chain in current `src/`; **runtime-probed** = observed `--seed 1` `farmbench play` dispatcher result (bun 1.4.5); **committed-artifact** = `docs/reference/scripted-year-baseline.json` / `scripted.ts`. No live model provider used; no files outside this folder modified.

## Verdict

**Ready with gaps.** The premium/standing/capacity/labour loop is genuinely wired to ledger cash and observable standing; the certification gate really blocks. Three gaps remain: no committed seed-1 scenario proves premium-net-of-labour cash, the certification rejection omits `enablingTool`, and all direct-channel catalog rows are provisional estimate/low.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Premiums, standing, capacity and gates readable via `get_market_channels` (runtime-probed). |
| 2. Premium | [stage-2-premium.md](stage-2-premium.md) | Standing-scaled engine price; caller price in `ignoredArgs`. |
| 3. Capacity | [stage-3-capacity.md](stage-3-capacity.md) | Daily cap enforced on the live sale and haul paths. |
| 4. Labour | [stage-4-labour.md](stage-4-labour.md) | Real `labor` debit / `cash` credit post. |
| 5. Standing | [stage-5-standing.md](stage-5-standing.md) | Delta persisted and fed back into premium. |
| 6. Certification gates | [stage-6-certification-gates.md](stage-6-certification-gates.md) | Gate blocks, but rejection lacks `enablingTool`. |
| 7. Catalog and tools | [stage-7-catalog-and-tools.md](stage-7-catalog-and-tools.md) | `markets.json` loaded; tools registered and routed. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | No committed direct-sale scenario. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | 3 open + 1 resolved. |

## Cross-cutting facts (source-verified)

- Price chain: `directSalePriceCents` (`direct-channels.ts:101-112`) → `directPremiumPct` (`:92`) → `market-channels.ts:928-932` → `settledLotPriceCents` (`:933-944`) → `sellSpotLot` (`:958-970`).
- Labour: `directLabourCostCents` (`:129`) → `market-channels.ts:948-956` (funds check) and `:972-998` (ledger post).
- Capacity: `directCapacityRemaining` (`:115`) → `market-channels.ts:713-727` and `tools/registry/logistics.ts:419`.
- Standing: `getBuyerStanding` → `directStandingDelta` (`market-channels.ts:728-729,999-1005`) → persisted in `marketSalePaths.directSales`.
