# Audit pack index — oilseed sunflower buyer farmer

Re-run against current `src/` and `lat.md` (2026-11-28). This pack fully replaces the previous stale content. Lens: `sunflower` oilseed sells in pounds to an oil manufacturer while ornamental `sunflower_flowers` bunches use a separate florist channel; units and outlets must not leak.

**Verdict: PARTIAL.** The missing oil-buyer channel, the ornamental product, and the per-pound declarations on direct channels are now **fixed**. The remaining defect is that the engine's sunflower base quote is a bushel literal about 2.7× the catalog ¢/lb reference, with three competing price authorities.

## Evidence legend

- **source-verified** — direct source read with caller chain.
- **runtime-probed** — fixed-seed CLI probe attempted; result recorded.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json`.

Probe command for every stage: `bun src/farmbench/cli.ts run --seed 1` (fixed seed 1). **Runtime status:** `bun` absent; Node 26 cannot load `bun:` imports (`ERR_UNSUPPORTED_ESM_URL_SCHEME`), so no fresh dispatcher delta was produced. Stage docs quote the committed seed-3 proxy delta and label it as such.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works |
| 2 Oilseed lot units | [stage-2-oilseed-lot-units.md](stage-2-oilseed-lot-units.md) | works |
| 3 Oil-manufacturer buyer | [stage-3-oil-manufacturer-buyer.md](stage-3-oil-manufacturer-buyer.md) | works / mispriced |
| 4 Unit leakage guard | [stage-4-unit-leakage-guard.md](stage-4-unit-leakage-guard.md) | works |
| 5 Grade truth | [stage-5-grade-truth.md](stage-5-grade-truth.md) | works |
| 6 Caller-price rejection | [stage-6-caller-price-rejection.md](stage-6-caller-price-rejection.md) | works |
| 7 Catalog and tool wiring | [stage-7-catalog-and-tool-wiring.md](stage-7-catalog-and-tool-wiring.md) | works |
| 8 Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | proxy-only evidence |

Findings: [findings-and-fixes.md](findings-and-fixes.md) — 4 findings (1 High / 1 High evidence / 1 Medium / 1 Info), plus now-fixed items.

## Grounding docs

`lat.md/catalog-domains.md#Catalog domains#Products, markets, and finance`, `lat.md/marketing-channels.md#Marketing channels#Direct channels`, `lat.md/enterprise-economics.md#Enterprise economics#Chains and sale paths`, `lat.md/core-primitives.md#Core primitives#Units`, `lat.md/crops.md#Crops and soil#Crop quality and rotation memory`, `lat.md/flowers.md#Catalog identity and units`.
