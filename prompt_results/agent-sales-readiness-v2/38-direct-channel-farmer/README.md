# The direct channel farmer — agentic readiness audit (v2)

Re-audit under one narrow lens: direct/CSA/food-hub premium scaled by standing, bounded by daily capacity, reduced by packing labour and gated by certification. Haul-to-elevator and private forwards are out of scope.

## Scope and method

- Read-only grounding in non-test `lat.md` docs ([[lat.md/marketing-channels#Marketing channels#Direct channels]], [[lat.md/compliance-trade#Compliance and trade integrity#Certifications]], [[lat.md/community-welfare#Community and welfare#Counterparty reputation]], [[lat.md/catalog-domains#Catalog domains#Products, markets, and finance]], [[lat.md/tool-domains#Tool domains#Registry groups]], [[lat.md/tool-domains#Tool domains#Schema fallbacks]], [[lat.md/agent-readiness]]) plus root `README.md`; excluded plans/deferred/tests/cache docs.
- Symbols opened in current source: `directSalePriceCents`/`directPremiumPct`/`directCapacityRemaining`/`directLabourCostCents`/`directStandingDelta`/`directDeliveryOutcome` (`src/farmbench/engine/direct-channels.ts:92-210`), `sell_direct` chain (`src/farmbench/tools/registry/market-channels.ts:335-1069`), catalog (`src/farmbench/catalog/data/markets/markets.json:54-163`), registry (`src/farmbench/tools/registry.ts:74,164`).
- **Runtime probe: attempted, not completed.** Three fixed-seed `bun src/farmbench/cli.ts --help` attempts (working bun 1.3.14 at `/home/opencode/.npm/_cacache/_npx/60c3515df86f25b1/node_modules/@oven/bun-linux-x64-baseline/bin/bun`; `bun`/`tsx` are not on PATH) each aborted with `error: EIO reading ".../src/farmbench/cli/commands/<random>.ts"` before any tool call. Copying `src/` out of the mount also failed with EIO. No runtime result is claimed: every finding below is **source-verified** (definition + live-caller chain in current `src/`) or **artifact-verified** (`docs/reference/scripted-year-baseline.json`, `src/farmbench/runner/scripted.ts`). No live model provider was invoked.

## Verdict

**Partially ready.** Premium, capacity, labour and standing are all live, real cash mechanics with caller prices rejected and the feedback loop closed through persisted standing. Gaps are limited to a diagnostic omission on the certification rejection and the absence of any direct-channel scenario in the committed reference year.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Premium/capacity/standing visible; certification block lacks enablingTool. |
| 2. Premium | [stage-2-premium.md](stage-2-premium.md) | Engine quote from standing-scaled premium settles cash. |
| 3. Capacity | [stage-3-capacity.md](stage-3-capacity.md) | Real daily cap with CAPACITY_EXCEEDED and remaining. |
| 4. Labour | [stage-4-labour.md](stage-4-labour.md) | Labour is a posted cash debit, not a memo. |
| 5. Standing | [stage-5-standing.md](stage-5-standing.md) | State-derived deltas persist and re-price the next sale. |
| 6. Certification gates | [stage-6-certification-gates.md](stage-6-certification-gates.md) | Gate blocks, but does not name its enabling tool. |
| 7. Catalog and tools | [stage-7-catalog-and-tools.md](stage-7-catalog-and-tools.md) | Catalog loads; tools registered with expressible args. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | No reference-year direct-channel scenario. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-04. |

## Cross-cutting facts

- `getBuyerStanding(state, channelId)` (`market-channels.ts:728`) is the single standing source for both pricing and the post-sale delta.
- Channel definitions are provisional (`markets.json` rows carry `provenance.source: estimate`, `confidence: low`) but are the authority actually read by the sale tool.
- Registry spread: `marketChannelsToolEntries` at `registry.ts:164`.

