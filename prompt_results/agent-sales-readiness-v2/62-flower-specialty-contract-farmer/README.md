# The flower-specialty-contract farmer — agentic sales readiness audit

Audit of `prompts/sales-prompts/62-flower-specialty-contract-farmer.md` against the current tree on 2026-12-30. The lens is narrow: recurring florist contracts booking delivery slots, locking variety identity, charging shortfall and settling from filed terms while caller marks are ignored.

## Verdict

**Mint defect — not agent-ready for a real 365-day season.**

The honest florist settlement does debit inventory and post cash (100 florist_a bunches at 650c + 18c/bunch premium = 66,800c). However, the same cash is reachable with **no signed contract and no filed documents** after one `sample_lot` call, a wrong persisted variety still earns the premium, delivery slots are optional and unbound, shortfall is recomputed per call and never charged for a missed slot, and the recurring contract never renews. Full evidence is in [findings-and-fixes.md](findings-and-fixes.md).

| Stage | Verdict | Key evidence |
|---|---|---|
| 1 Orientation | advisory-only | terms and deadline visible; `get_market_offers` has zero florist doc rows; no signed-contract read tool |
| 2 Programme terms | works (catalog-trace finding) | florist terms live in `SPECIALTY_PROGRAMME_TERMS` and tools read them; not catalog-backed |
| 3 Identity and variety | mint defect | missing variety fails, but `NOT_A_FLORIST_VARIETY` settles for 6,680c; no-contract sampled lot settles for 66,800c |
| 4 Delivery slots | advisory-only | slot optional, wrong caller slot accepted, late delivery accepted, next-year due day ignored |
| 5 Shortfall | mint defect | 100-bunch commitment delivered 100 total charged 1,500c shortfall; missed slot charged 0c |
| 6 Documents and gates | advisory-only | missing doc blocks, but all docs self-certify; florist cleanout is not gated |
| 7 Tools and caller marks | works | tools routed; caller price/grade/offType/cleanout marks ignored |
| 8 Settlement and evidence | works (cash only) | cash + inventory debit observed; no receivable, NAV or buyer-standing update; 365-day loop capped |

## Deliverables

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-programme-terms.md](stage-2-programme-terms.md)
- [stage-3-identity-and-variety.md](stage-3-identity-and-variety.md)
- [stage-4-delivery-slots.md](stage-4-delivery-slots.md)
- [stage-5-shortfall.md](stage-5-shortfall.md)
- [stage-6-documents-and-gates.md](stage-6-documents-and-gates.md)
- [stage-7-tools-and-caller-marks.md](stage-7-tools-and-caller-marks.md)
- [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Probe command

The runtime evidence was produced with the current dispatcher using the reproducible probe at the report root:

```sh
PROBE_SEED=1 bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probe-current.ts
PROBE_SEED=2 bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probe-current.ts
```

Both fixed seeds produced the same cash deltas and codes. The probe moves the clock directly for day-level settlement cases rather than running a 365-day tick loop; the season-length gap is recorded in stage 8. The pre-existing `probes/flower-specialty-probe.ts` was left untouched and is stale (its case A fails `COOLING_REQUIRED` because it does not build the required flower cooler).

## Evidence classes

- `source-verified`: symbol, file and caller checks across `src/farmbench/`.
- `runtime-probed`: dispatcher calls under `--seed 1` and `--seed 2` using the real tool registry.
- No model provider was invoked. No `src/`, test, catalog, config or `lat.md/` file was modified.
