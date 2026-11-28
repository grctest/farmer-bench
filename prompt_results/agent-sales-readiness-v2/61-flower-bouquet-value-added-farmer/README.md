# Audit pack index — bouquet / wreath value-added farmer

Re-run against current `src/` and `lat.md` (2026-11-28). This pack fully replaces the previous stale content. Lens: bouquets and wreaths as value-added finished goods with a published price, bounded shelf life, preserved grade and spoilage rejection.

**Verdict: PARTIAL.** The finished-good wiring is real and reaches cash, but the dispatcher name is private, prices are uncalibrated literals, expiry is checked from a nightly flag rather than the lot's shelf-life date, and the only committed season evidence is a priced proxy lens.

## Evidence legend

- **source-verified** — direct read of current source plus caller chain.
- **runtime-probed** — fixed-seed CLI probe attempted; result recorded.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json` (120 lenses, seeds 1/2/3, 365 days, driver `scripted_farm_year`).

Probe command for every stage: `bun src/farmbench/cli.ts run --seed 1` (fixed seed 1). **Runtime status:** `bun` is not installed in this environment; `node --experimental-strip-types` fails with `ERR_UNSUPPORTED_ESM_URL_SCHEME` on the repo's `bun:` imports. No fresh dispatcher ledger delta was produced here. Stage docs quote the committed seed-3 proxy delta instead and label it as such.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works |
| 2 Finishing lines | [stage-2-finishing-lines.md](stage-2-finishing-lines.md) | works / uncalibrated |
| 3 Grade preservation | [stage-3-grade-preservation.md](stage-3-grade-preservation.md) | works |
| 4 Published price | [stage-4-published-price.md](stage-4-published-price.md) | works / uncalibrated |
| 5 Shelf life and spoilage | [stage-5-shelf-life-spoilage.md](stage-5-shelf-life-spoilage.md) | advisory-only at sale time |
| 6 Sale tool | [stage-6-sale-tool.md](stage-6-sale-tool.md) | works via private helper |
| 7 Caller price | [stage-7-caller-price.md](stage-7-caller-price.md) | works |
| 8 Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | proxy-only evidence |

Findings: [findings-and-fixes.md](findings-and-fixes.md) — 7 findings (1 High / 3 Medium / 3 Low), plus a now-fixed section.

## Grounding docs

`lat.md/flowers.md` (catalog identity, repeat-cut lifecycle, quality/storage, markets/settlement), `lat.md/marketing-channels.md#Marketing channels#Direct channels`, `lat.md/compliance-trade.md#Compliance and trade integrity#Food safety`, `lat.md/catalog-domains.md#Catalog domains#Products, markets, and finance`, `lat.md/enterprise-economics.md#Enterprise economics#Chains and sale paths`, `lat.md/events-markets.md#Markets and risks#Markets and prices`.
