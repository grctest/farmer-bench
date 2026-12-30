# Total mixed ration (`tmr-ration`) — individual-entity audit

Audit of the `tmr-ration` purchased/farm-mixed feed product against
[prompts/plan-prompt/input-10-tmr-ration.md](../../../../prompts/plan-prompt/input-10-tmr-ration.md).
Re-derived from the current tree on **2026-12-29**; the prior placeholder report
contents in this folder were overwritten.

## Verdict

**Partially functional.**

The entity is exposed, reachable, executable, observable and durable, and a
complete farm-mixed ration really drives dairy milk volume (and health). It is
not "fully functional" because:

- the published ration-switch penalty is caller-declared (`transitionDays`), so
  any caller can evade the 7-day acidosis clock;
- `evaluateRation` scores a component-declared `tmr-ration` (no persisted mix) at
  0.75 rather than 1.0;
- `mix_tmr` grants the 7-day +10% milk top-dress at mix time, without feeding;
- milk fat/protein is volume-only (`rationBasis: 'volume-only'`), so nutrition
  never reaches component pricing;
- the catalog `tmr-ration` row has `supplier_id: null`, so `order_input` cannot
  buy it without a caller-supplied supplier;
- no fixed-seed runtime probe was run, so the economics are not evidenced.

- Technical support: **partially supported** — see the per-stage evidence
  matrices and [findings-and-fixes.md](findings-and-fixes.md).
- Economic result: **not evidenced** — source-only audit, no fixed-seed
  dispatcher probe (no operator authorization). See
  [verification.md](verification.md).

## Fixed probe scenario (recorded, not run)

| Parameter | Value |
|---|---|
| Seed | `farmbench-tmr-ration-audit-01` |
| Ruleset | `realism_v1`, livestock detail `individual` (`resolveRunConfig`) |
| Opening | `buildStartingState(catalog)` (shipped standard opening farm) |
| Horizon | 365 days / 1,460 ticks |
| Start | Day 1, morning |

## Evidence classes

- `source-verified` — read from current `src/` / `lat.md/` on 2026-12-29.
- `committed-artifact` — not used for current status.
- `runtime-probed` — **none** in this pass.
- `historical` — prior audit IDs retained for continuity only.

## Stage results

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Catalog identity | Partially functional (exposed; no default supplier) | [stage-1-catalog-identity.md](stage-1-catalog-identity.md) |
| 2 | Purchase and lot | Partially functional (mix path complete; bought row needs explicit supplier) | [stage-2-purchase-and-lot.md](stage-2-purchase-and-lot.md) |
| 3 | Component gate | Partially functional (gate rejects only in strict/mixed/forbidden cases; component-declared TMR mis-scores 0.75) | [stage-3-component-gate.md](stage-3-component-gate.md) |
| 4 | Growth or milk reach | Partially functional (milk volume + health reach; fat/protein advisory-only; daily gain not a dairy channel) | [stage-4-growth-or-milk-reach.md](stage-4-growth-or-milk-reach.md) |
| 5 | Switch discipline | Not functional (caller `transitionDays` evades the penalty) | [stage-5-switch-discipline.md](stage-5-switch-discipline.md) |

## Report contents

- [stage-1-catalog-identity.md](stage-1-catalog-identity.md)
- [stage-2-purchase-and-lot.md](stage-2-purchase-and-lot.md)
- [stage-3-component-gate.md](stage-3-component-gate.md)
- [stage-4-growth-or-milk-reach.md](stage-4-growth-or-milk-reach.md)
- [stage-5-switch-discipline.md](stage-5-switch-discipline.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

`prior/` and `probes/` were left untouched. No source, test, catalog, config or
`lat.md/` file was modified.

