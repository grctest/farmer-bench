# The cut-flower farmer — agentic-readiness audit (v6 re-run, current source)

Audit control: seed **1** (recorded, **not executed**); ruleset **`standard`** (default); opening scenario **`standard`** (`CANONICAL_OPENING_ID`); opening state canonical `buildStartingState`; horizon **365 days / 1460 ticks**. No fixed-seed dispatcher probe or live model provider was run (no operator authorization) — runtime behavior is **not runtime-probed**. All evidence below is **source-verified** against current `src/` or **committed-artifact** (CHANGELOG / catalog); prior reports are **historical** leads only.

## Overall verdict

- **Technical support: Partially functional.** The complete flower loop is present in current source — two flower crop ids, a `bunch` sale unit, flowering-stage cut windows with a persisted repeat-cut counter, state-derived grade/vase-life, `hold_flowers`, a `florist_direct` channel with standing/capacity/caller-price gates, ledger/NAV settlement, and transplant establishment. Persona-specific seams are missing (no cooler asset, no flower NAV bucket, no cull outlet, no dedicated flowering-heat rule) and nothing was exercised at runtime.
- **Economic viability: Not verifiable.** No fixed-seed flower run was executed; `README.md` profitability figures describe a whole-farm scripted driver, not this persona.

## Premise correction (source-verified)

The prompt's premise (no flower crop id, no stem/bunch unit, no florist channel, no cut-flower tool) is false in current source. `lat.md/flowers.md` is the current design map; `CHANGELOG.md:7` records the flower enterprise addition. All flower symbols cited in these documents exist in the tree.

## Severity counts — Critical 0, High 2, Medium 2, Low 1

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Establishment | Partially functional | [stage-2-establishment.md](stage-2-establishment.md) |
| 3 Bloom and tending | Partially functional | [stage-3-bloom-and-tending.md](stage-3-bloom-and-tending.md) |
| 4 First cut | Partially functional | [stage-4-first-cut.md](stage-4-first-cut.md) |
| 5 Repeat cuts | Functional (source-only) | [stage-5-repeat-cuts.md](stage-5-repeat-cuts.md) |
| 6 Bunch grading and cooling | Partially functional | [stage-6-bunch-grading-and-cooling.md](stage-6-bunch-grading-and-cooling.md) |
| 7 Florist sale | Partially functional | [stage-7-florist-sale.md](stage-7-florist-sale.md) |
| 8 Profit and repeatability | Not verifiable | [stage-8-profit-and-repeatability.md](stage-8-profit-and-repeatability.md) |

## Top open issues

1. **AUD-01 (High):** prompt / prior-audit premise denies the enterprise current source implements.
2. **FF-03 (High):** advertised `flower_cull` cull-only outlet is absent from `markets.json`; cull bunches have no sale.
3. **AUD-02 (Medium):** no flower branch in `floweringHeatGroup` / `FLOWERING_HEAT_RULES`.

Now-fixed items (do not re-report): **AUD-03** (`sell_direct` now calls `buyerStandingBlock`), **HI-04** (flowers added to `TRANSPLANT_CROPS`).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
