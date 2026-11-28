# Audit pack index — flower grade-premium farmer

Re-run against current `src/` and `lat.md` (2026-11-28). This pack fully replaces the previous stale content. Lens: `florist_a/b/c/cull` haircuts come from the lot, interact with standing, and cannot be regraded by a caller at sale time.

**Verdict: PARTIAL.** The four haircuts are live in the canonical table and a caller grade cannot move cash, but two cited helpers are advisory for the flower path, the settlement comment is stale, the literal `florist_cull` key is actually `cull`, and committed evidence is proxy-only.

## Evidence legend

- **source-verified** — direct source read with caller chain.
- **runtime-probed** — fixed-seed CLI probe attempted; result recorded.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json`.

Probe command for every stage: `bun src/farmbench/cli.ts run --seed 1` (fixed seed 1). **Runtime status:** `bun` absent; Node 26 cannot load `bun:` imports (`ERR_UNSUPPORTED_ESM_URL_SCHEME`), so no fresh dispatcher delta was produced. Stage docs quote the committed seed-3 proxy delta and label it as such.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works |
| 2 Grade truth from lot | [stage-2-grade-truth-from-lot.md](stage-2-grade-truth-from-lot.md) | works |
| 3 Published haircut table | [stage-3-published-haircut-table.md](stage-3-published-haircut-table.md) | works / stale comment |
| 4 Standing interaction | [stage-4-standing-interaction.md](stage-4-standing-interaction.md) | works / mis-cited helper |
| 5 No regrading by caller | [stage-5-no-regrading-by-caller.md](stage-5-no-regrading-by-caller.md) | works |
| 6 Lot value cap | [stage-6-lot-value-cap.md](stage-6-lot-value-cap.md) | works |
| 7 Tool and catalog wiring | [stage-7-tool-and-catalog-wiring.md](stage-7-tool-and-catalog-wiring.md) | works / advisory twin |
| 8 Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | proxy-only evidence |

Findings: [findings-and-fixes.md](findings-and-fixes.md) — 6 findings (1 High / 2 Medium / 3 Low/Info), plus now-fixed items.

## Grounding docs

`lat.md/enterprise-economics.md#Enterprise economics#Chains and sale paths`, `lat.md/crops.md#Crops and soil#Crop quality and rotation memory`, `lat.md/marketing-channels.md#Marketing channels#Direct channels`, `lat.md/community-welfare.md#Community and welfare#Counterparty reputation`, `lat.md/catalog-domains.md#Catalog domains#Products, markets, and finance`, `lat.md/flowers.md#Quality, storage, and postharvest`.
