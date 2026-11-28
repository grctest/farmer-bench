# Audit pack index — recurring florist contract farmer

Re-run against current `src/` and `lat.md` (2026-11-28). This pack fully replaces the previous stale content. Lens: recurring florist contracts book delivery slots, lock identity/variety, charge shortfall, and settle from filed terms while caller marks are ignored.

**Verdict: PARTIAL.** A real `florist_recurring` programme with documents, slots and a per-bunch shortfall is wired into state-derived settlement, but two cited helpers are advisory/dead and the only committed season evidence is a priced proxy lens.

## Evidence legend

- **source-verified** — direct source read with caller chain.
- **runtime-probed** — fixed-seed CLI probe attempted; result recorded.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json`.

Probe command for every stage: `bun src/farmbench/cli.ts run --seed 1` (fixed seed 1). **Runtime status:** `bun` is absent; Node 26 cannot load `bun:` imports (`ERR_UNSUPPORTED_ESM_URL_SCHEME`), so no fresh dispatcher delta was produced. Stage docs quote the committed seed-3 proxy delta and label it as such.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works |
| 2 Programme terms | [stage-2-programme-terms.md](stage-2-programme-terms.md) | works / naming risk |
| 3 Identity and variety | [stage-3-identity-and-variety.md](stage-3-identity-and-variety.md) | works |
| 4 Delivery slots | [stage-4-delivery-slots.md](stage-4-delivery-slots.md) | works |
| 5 Shortfall | [stage-5-shortfall.md](stage-5-shortfall.md) | works |
| 6 Documents and gates | [stage-6-documents-and-gates.md](stage-6-documents-and-gates.md) | works / advisory helper |
| 7 Tools and caller marks | [stage-7-tools-and-caller-marks.md](stage-7-tools-and-caller-marks.md) | works |
| 8 Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | proxy-only evidence |

Findings: [findings-and-fixes.md](findings-and-fixes.md) — 6 findings (1 High / 1 Medium / 4 Low/Info), plus now-fixed items.

## Grounding docs

`lat.md/compliance-trade.md#Compliance and trade integrity#Specialty contracts and identity preservation`, `lat.md/marketing-channels.md#Marketing channels#Specialty contracts`, `lat.md/marketing-channels.md#Marketing channels#Forward contracts and collections`, `lat.md/catalog-domains.md#Catalog domains#Products, markets, and finance`, `lat.md/events-markets.md#Markets and risks#Contracts and futures`, `lat.md/flowers.md#Markets and settlement`.
