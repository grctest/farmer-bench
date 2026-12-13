# Total mixed ration (`tmr-ration`) - entity readiness audit

Fixed evidence setup: seed **42**, current ruleset (`realism_v1`), opening scenario **standard diversified farm**, horizon **365 days**. Runtime **not re-probed**; every claim below is source-derived from the current tree or labelled otherwise.

## Overall verdict: **Partially functional**

- **Technical support: Partial.** The entity exists end to end at the source level: a catalog feed row, an `order_input` purchase path, a `mix_tmr` wagon path that mints a uniquely identified `tmr-ration` lot carrying its persisted component list, a feed handler that evaluates the ration from product ids (never a caller nutrition value), a Night husbandry caller that consumes the completeness multiplier for gain/milk/health, and a milk path that consumes the 7-day TMR top-dress. Several gates are weaker than the brief requires: the switch penalty is evadable by a caller-declared `transitionDays`, a bare TMR label fed beside its four component lots still scores 0.75, a mixed lot is charged sorting waste as if it were 100% grain, and the 7-day milk top-dress is stamped without a completed feed.
- **Economic result: Not evidenced.** The `tmr-ration` row is `estimate/low`, all component feed prices are provisional, and no fixed-seed season was run under this batch's no-runtime rule.

## Index

| File | Stage |
| --- | --- |
| [stage-01-catalog-identity.md](./stage-01-catalog-identity.md) | 1 catalog identity |
| [stage-02-purchase-lot.md](./stage-02-purchase-lot.md) | 2 purchase and lot |
| [stage-03-component-gate.md](./stage-03-component-gate.md) | 3 component gate |
| [stage-04-growth-milk.md](./stage-04-growth-milk.md) | 4 growth or milk reach |
| [stage-05-switch-discipline.md](./stage-05-switch-discipline.md) | 5 switch discipline |
| [findings-and-fixes.md](./findings-and-fixes.md) | Ranked findings with fixes and regression scenarios |
| [verification.md](./verification.md) | Evidence classes, queries, and what was not verified |

## Headline findings

| ID | Severity | Finding |
| --- | --- | --- |
| TMR-01 | High | Caller-declared `transitionDays >= 7` suppresses the acidosis hazard and the 7-day switch penalty with no persisted transition evidence. |
| TMR-02 | Medium | A bare `tmr-ration` label fed together with all four component lots still evaluates 0.75 because the dairy early return ignores fed components when `mixedComponents` is undefined. |
| TMR-03 | Medium | `tmr-ration` is `supplier_id: null` and "made on-farm", yet `order_input` will buy it at 45c/kg when the caller names any supplier that stocks feed. |
| TMR-04 | Medium | Feeding a mixed TMR computes grain inclusion from the `tmr-ration` label (100% grain) instead of the persisted `grainSharePct`, charging 25% sorting waste on a balanced mix. |
| TMR-05 | Medium | The 7-day dairy top-dress is stamped by `mix_tmr` without any feeding, and by `feed` regardless of ration completeness. |
| TMR-06 | Medium | Milk fat/protein are `volume-only`: the ration moves milk volume but never the components that set settlement price. |
| TMR-07 | Low | Economics not evidenced: provisional prices and no fixed-seed season. |

Counts: 1 High / 5 Medium / 1 Low, all **source-verified** except TMR-07's economic claim, which is **source-verified / needs-runtime**.
