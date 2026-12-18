# Market analyst information provider entity audit (`market_analyst`)

**Overall verdict: Partially functional.**

- **Technical support: Partially functional.** One paid read is wired end to end
  (`get_advice` -> Night delivery -> persisted signal -> `sell_spot` / basis /
  HTA consumption -> observation and alerts), but the same-day multi-crop path
  is rejected by the invariant hub, the owner-hours seam never resets, bounded
  stores can drop a paid report, and four advertised topics have no consumer.
- **Economic result: Not verifiable (source-derived expectation marginal to
  negative).** The 50,000c fee posts correctly and the +/-1% sale cap is real,
  but at the cap one advised sale must exceed 5,000,000c just to break even, the
  expected +0.435% needs about 11,500,000c, a free neighbour source reaches the
  same cap, and the 24,000c/year `market_news` subscription waives the fee and
  improves lag and fidelity. No fixed-seed 365-day run was executed.

## Fixed evidence parameters

| Parameter | Value | Basis |
|---|---|---|
| Seed | `market-analyst-reaudit-2026-12` | Chosen and recorded; not executed (no probe was authorized), so it labels the reasoning only. |
| Ruleset | `realism_v1` | source-verified: `src/farmbench/engine/run-config.ts#resolveRunConfig` lines 232-233. |
| Opening scenario | Default home-place farm: 40-acre `F-001`, 10,000,000c cash, 5,000,000c operating line. | source-verified: `src/farmbench/engine/scenario.ts` lines 82-83, 708-710, 772-815. |
| Horizon | 365 days / 1,460 ticks. | source-verified: root `README.md` line 13; `src/farmbench/engine/tick.ts#runTick`. |

No runtime probe was authorized, so every runtime claim is marked **not
re-probed**. Nothing was run: no `bun test`, no check chain, no live model
provider, no dispatcher probe. Source, `lat.md` design docs and committed tests
were read; no source, test, catalog, configuration or `lat.md` file was modified.

## Documents

| Stage (prompt section 3) | Document | Result |
|---|---|---|
| Method and the seven gates | [00-method-and-gates.md](00-method-and-gates.md) | Crosswalk |
| 1 Identity, service ID and discovery | [01-identity-discovery.md](01-identity-discovery.md) | Fully functional |
| 2 What it does versus what it records | [02-what-it-does.md](02-what-it-does.md) | Partially functional |
| 3 Best time to engage | [03-best-time.md](03-best-time.md) | Fully functional (one Low) |
| 4 Worst time and lag consequences | [04-worst-time-lag.md](04-worst-time-lag.md) | Partially functional |
| 5 Booking, lead time and capacity | [05-booking-capacity.md](05-booking-capacity.md) | Partially functional |
| 6 Pricing and reputation | [06-pricing-reputation.md](06-pricing-reputation.md) | Partially functional |
| 7 Service quality and gates | [07-service-quality-gates.md](07-service-quality-gates.md) | Partially functional |
| 8 Cancellation, penalties and failure modes | [08-cancellation-failure.md](08-cancellation-failure.md) | Partially functional |
| 9 Interaction with fields, herds, machines, staff | [09-interactions.md](09-interactions.md) | Fully functional |
| 10 Settlement, ledger and NAV | [10-settlement-nav.md](10-settlement-nav.md) | Fully functional (fee) / Partial durability |
| 11 Standing and reputation | [11-standing.md](11-standing.md) | Fully functional (standing-neutral by design) |
| 12 Profit and repeatability | [12-profit-repeatability.md](12-profit-repeatability.md) | Partial (technical) / Not verifiable (economic) |
| 13 Invariants, guard paths, 365-day durability | [13-invariants-durability.md](13-invariants-durability.md) | Partially functional |

## Findings

17 findings: **0 Critical, 4 High, 5 Medium, 8 Low**.
See [findings-and-fixes.md](findings-and-fixes.md).

- High: MA-101 subject-blind advice identity; MA-102 owner-hours seam never
  resets; MA-103 bounded queues/keys evict paid requests and can desync; MA-104
  four advertised topics have no consumer (basis/HTA are wired).
- Medium: MA-105 snapshot-anchored price signal; MA-106 accuracy is not a
  directional hit rate; MA-107 subscription dominates the per-read fee; MA-108
  source-blind cap/free-source dominance; MA-109 full-price unusable
  source/topic pairs.
- Low: MA-110 `cropId` ignored; MA-111 no info slice at opening; MA-112 Night
  delivery / backdated label; MA-113 retained-read holes; MA-114 non-price
  signals at `sell_spot`; MA-115 multiplier reference mismatch; MA-116
  incomplete invariant coverage; MA-117 owner-hours gate hard-codes 16
  instead of the published 12-hour band.

## Method summary

1. Read the design docs named by the prompt (`lat.md/` non-test pages plus root
   `README.md`/`CHANGELOG.md`) before any report, per the prompt.
2. Traced `TOOL_REGISTRY` -> `providerVisibleTools`/`exportToolSchemas` ->
   `availableToolsForState` -> `validateToolArgs`/`normalizeToolArgKeys` ->
   `invokeTool` for `get_advice`, then handler -> `advanceAdviceNight` ->
   `deliveredSignals` -> `sell_spot`/`sign_marketing_contract`/`price_hta` ->
   observation/alerts -> ledger/NAV/scoring -> invariants.
3. Checked the analyst-specific consumers and every named helper in the prompt,
   plus success, rejection and rollback paths, schema parity, caller-controlled
   economics, units, id uniqueness, phase/horizon boundaries and persistence
   across a tick and the year boundary.
4. Re-derived the price-multiplier arithmetic from the published constants and
   labelled it source-derived arithmetic: it proves bounds and distributions,
   not runtime success.
5. Consulted the earlier pass's documents only as historical hints, then
   re-verified each claim in current source. The earlier folder was overwritten
   by this report set.

Evidence classes: **source-verified**, **committed-artifact**,
**runtime-probed** (none), **historical**. Full claim ledger:
[verification.md](verification.md).
