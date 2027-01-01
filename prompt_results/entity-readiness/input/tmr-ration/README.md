# Total mixed ration (`tmr-ration`) — individual-entity audit

Audit of the `tmr-ration` purchased/farm-mixed feed product against
[prompts/plan-prompt/input-10-tmr-ration.md](../../../../prompts/plan-prompt/input-10-tmr-ration.md).
Re-derived from the current tree on **2026-12-29**; the prior placeholder report
contents in this folder were overwritten.

## Verdict (post-implementation, 2027-01-01)

**Fully functional and verified.**

Every finding from the 2026-12-29 audit (TMR-01 … TMR-08) is now implemented and
pinned by a passing regression suite, and the fixed-seed economics lens
(`probes/tmr-economics-probe.ts`) confirms the complete ration pays. The
entity is exposed, reachable, executable, effective, observable and durable:

- the published 7-day switch penalty is derived from persisted `feedLot`
  state — a caller's `transitionDays` is echoed in `ignoredArgs`, never honoured;
- a `tmr-ration` lot fed with its four declared components scores 1.0 (a
  label-only lot remains the 0.75 substitute);
- the catalog `tmr-ration` row carries `supplier_id: feed_mill` and
  `price_index: feed`, so `order_input` buys it by product id alone;
- the automatic feeder publishes the same feed-lot composition seam and
  7-day top-dress the manual feed handler writes;
- `mix_tmr` no longer grants the top-dress at mix time — it is stamped only when
  a `tmr-ration` lot is actually fed and is exposed in `herd.ration`
  (`topDressActive`, `topDressDaysRemaining`, wrapped `fedTMRUntil*`);
- the persisted ration reaches milk fat/protein through `deriveMilkComponents`
  (`rationBasis: 'ration-adjusted'`), so a complete TMR prices differently
  from an incomplete ration;
- `evaluateRation` normalises species aliases and never hands an unknown
  species a free complete ration;
- a repeated mixed-ration feed no longer re-stamps the switch clock (discovered
  and fixed during implementation, TMR-09).

- Technical support: **fully supported** — see the per-stage evidence matrices
  and the implementation status appended to
  [findings-and-fixes.md](findings-and-fixes.md).
- Economic result: **probed at a fixed seed** — the 14-day lens at
  `farmbench-tmr-ration-audit-01` shows the complete-TMR arm ahead of both the
  label-only arm and the hay control on milk units and total value delta
  (574.97 > 479.14 > 435.59 milk units; NAV delta 81,182c vs 78,576c hay).
  See [verification.md](verification.md) for the full JSON.

<details>
<summary>Original audit verdict (2026-12-29, pre-implementation evidence)</summary>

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

</details>

## Stage results (post-implementation)

| # | Stage | Verdict | Implementation evidence |
|---|---|---|---|
| 1 | Catalog identity | Functional | `feed.json` `tmr-ration`: `supplier_id: feed_mill`, `price_index: feed`; `order_input` prices from catalog (TMR-03) |
| 2 | Purchase and lot | Functional | `mix_tmr` + `order_input` both mint unique lots and conserve value; bought row is purchasable by id alone (TMR-03) |
| 3 | Component gate | Functional | `evaluateRation` scores a component-declared TMR at 1.0, label-only at 0.75 with exact `missing`; species-normalised; unknown species incomplete (TMR-02, TMR-08) |
| 4 | Growth or milk reach | Functional | Complete ration drives milk volume and health; persisted ration now reaches fat/protein and component pricing (TMR-06); auto-feeder publishes the same seam (TMR-04) |
| 5 | Switch discipline | Functional | Switch stamp derived from persisted `feedLot`; caller `transitionDays` echoed in `ignoredArgs`; `mix_tmr` no longer stamps; repeats do not re-stamp (TMR-01, TMR-05, TMR-09) |

## Report contents

- [stage-1-catalog-identity.md](stage-1-catalog-identity.md)
- [stage-2-purchase-and-lot.md](stage-2-purchase-and-lot.md)
- [stage-3-component-gate.md](stage-3-component-gate.md)
- [stage-4-growth-or-milk-reach.md](stage-4-growth-or-milk-reach.md)
- [stage-5-switch-discipline.md](stage-5-switch-discipline.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

`prior/` was left untouched. Implementation added the fixed-seed probe
`probes/tmr-economics-probe.ts`; source, tests, catalog and engine changes are
recorded in [findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md).

