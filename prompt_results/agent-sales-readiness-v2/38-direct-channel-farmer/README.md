# Direct channel farmer - agent-readiness audit (v2 re-run)

**Lens:** CSA/local/food-hub premiums scale with standing under daily capacity, certification
gates and packing labour.
**Persona:** an AI agent playing one fixed-seed 365-day season through the public tool surface
(`--seed 1`), never a live model provider. It lists direct channels, builds standing through
on-time fulfilment, sells up to the daily capacity, earns a certification gate and checks that
packing labour reduced cash. It tries a caller-supplied premium and expects rejection. It never
hauls to an elevator or signs forwards.
**Scope guard:** general certification upkeep, home life and succession are out of scope except
where a direct sale directly changes them.

## Verdict

**READY-WITH-GAPS.** The crop direct-sale loop is genuinely wired end to end: the catalog's nine
channels load, `sell_direct` is routed, the crop premium is derived from persisted standing and
settles real cash, packing labour posts a balanced cash debit, buyer standing is persisted and fed
back into the next premium, and a missing certification blocks the channel. A seed-1 dispatcher
probe confirms each of those with real numbers.

The gaps are material, not cosmetic. The documented **daily channel capacity is not a channel
cap**: it is counted per `channel:crop:unit` bucket, and a seed-1 probe sold 500 bu corn + 500 bu
soybean + 100 bu corn on a 600-unit channel in one day while `get_market_channels` reported
`remainingCapacity: 0` before the last sale. Packing labour is charged per declared sale unit, so
a pound-denominated channel (sunflower, pumpkin) charges 45 c/lb of labour against a premium of
2.75-5.5 c/lb - the "premium" channel is a guaranteed loss. The livestock-product branch of the
same tool pays the headline premium unscaled by standing. A missing certification is refused
without naming `apply_certification`, and the channel readout points at `sell_direct` even when
the gate is unsatisfied. And the crop guide/field status advertise a `sign_forward_contract` tool
that does not exist (the registered tool is `sign_marketing_contract`).

## Stage documents

| # | Stage | Document | Status | Headline |
|---|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | partial | Channels expose premium/capacity/gate, but no standing-scaled premium or direct quote. |
| 2 | Premium | [02-premium.md](02-premium.md) | works with gaps | Standing-scaled for crops; unscaled for animal products; negative premiums clamp to 0. |
| 3 | Capacity | [03-capacity.md](03-capacity.md) | broken as a channel cap | Per-crop bucket lets a 600-unit channel sell 1,100 units/day; readout disagrees. |
| 4 | Labour | [04-labour.md](04-labour.md) | works with calibration gap | Real balanced cash cost, but charged per unit without unit normalization. |
| 5 | Standing | [05-standing.md](05-standing.md) | works with gaps | +2 persists and moves the next premium; miss/-8 path is effectively unreachable. |
| 6 | Certification gates | [06-certification-gates.md](06-certification-gates.md) | partial | Gate blocks and premium resolves, but no enabling tool and crop scope disagrees. |
| 7 | Catalog and tools | [07-catalog-and-tools.md](07-catalog-and-tools.md) | works with gaps | Nine channels load; `sell_direct` routed; no direct quote; one zero-term channel. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | works with gaps | Cash, labour and standing move; no full-season direct-only evidence exists. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.

## Evidence labels

- **source-verified** - read in this checkout (file/symbol cited with its live-caller chain).
- **runtime-probed** - executed here on seed 1: `_probe-seed1-dispatcher.ts` (dispatcher probe,
  real run + real tool invocations) and small helper probes quoted inline.
- **committed-artifact** - a committed doc or reference artifact.
- **play-probe** - `bun src/farmbench/cli.ts play --seed 1 --script _probe-seed1.txt`, the real
  dispatcher driven through the CLI play loop.

No test suite was run (operator constraint for compute reasons). The only executed code is the
seed-1 play/probe scripts kept beside this index.

## Key authorities read

- `lat.md/marketing-channels.md#Direct channels`, `lat.md/compliance-trade.md#Certifications`,
  `lat.md/community-welfare.md#Counterparty reputation` (the lens docs), plus the rest of the
  non-test `lat.md` graph and `README.md`.
- `src/farmbench/engine/direct-channels.ts` (all helpers),
  `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` (`sell_direct`,
  `get_market_standing`), `src/farmbench/tools/registry/quotes.ts#getMarketChannels`,
  `src/farmbench/engine/buyer-standing.ts#getBuyerStanding`,
  `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`,
  `src/farmbench/catalog/data/markets/markets.json`, and
  `src/farmbench/catalog/markets.ts#loadMarketCatalog`.
