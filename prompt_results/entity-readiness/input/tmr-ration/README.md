# Total mixed ration (`tmr-ration`) — entity readiness audit

Fixed evidence setup: seed **42**, current ruleset, opening scenario **standard diversified farm**, horizon **365 days**. Runtime **not re-probed**; findings are source-derived.

## Overall verdict: **Partially functional**

(original verdict -> enhanced verdict: **Partially functional -> Partially functional**, unchanged. Enhancement pass counts: 4 confirmed / 1 corrected / 0 invalidated / 1 new (NEW-01, Medium: a mixed TMR lot fed with caller-declared components double-debits those lots).)

- **Technical support: Partial.** The `mix_tmr` handler is real: it validates four component lots, consumes them into a uniquely identified `tmr-ration` lot carrying the persisted wagon-mix list, posts state-derived fuel/wear, and the completeness multiplier reaches nightly gain and milk volume. `evaluateRation` genuinely reads `SPECIES_RATIONS` and `TMR_COMPONENTS`.
- **Economic result: Not evidenced.** No fixed-seed season was run; the ration price (45c/kg) and all feed prices are `estimate/low`.

## Index

| File | Stage |
| --- | --- |
| [stage-01-catalog-identity.md](./stage-01-catalog-identity.md) | 1 catalog identity |
| [stage-02-purchase-lot.md](./stage-02-purchase-lot.md) | 2 purchase and lot |
| [stage-03-component-gate.md](./stage-03-component-gate.md) | 3 component gate |
| [stage-04-growth-milk.md](./stage-04-growth-milk.md) | 4 growth or milk reach |
| [stage-05-switch-discipline.md](./stage-05-switch-discipline.md) | 5 switch discipline |
| [findings-and-fixes.md](./findings-and-fixes.md) | Findings |
| [verification.md](./verification.md) | Verification |

## Headline findings
- **TMR-01 (Medium)** A label-only `tmr-ration` is accepted as complete at feed time but scored 0.75 the same night: `mixedComponents` is passed only by the feed handler.
- **TMR-02 (Medium)** Nightly, nutrition and processing callers omit `mixedComponents`, so the "persisted wagon-mix is authoritative" claim holds only at feed time.
- **TMR-03 (Medium)** The catalog marks `tmr-ration` as on-farm-made with `supplier_id: null`, yet it carries a purchase price and the same identity as a mixed lot.
- **NEW-01 (Medium, enhancement pass)** Feeding a mixed TMR lot with caller-declared components double-debits the component lots.
