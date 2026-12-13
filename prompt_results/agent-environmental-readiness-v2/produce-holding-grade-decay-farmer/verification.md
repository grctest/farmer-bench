# Verification

## Method

- Source-only audit of `/workspace/farmer-bench` at the current checkout. No game run, no
  dispatcher probe, no live model provider, no test suite and no full check chain.
- Design intent read from `lat.md/crops.md`, `lat.md/enterprise-economics.md`,
  `lat.md/weather.md` and `README.md`.
- Every finding is traced to a file and symbol. Runtime behavior is **not re-probed**.

## Checks performed

| Check | Result |
|---|---|
| Profile resolved from catalog by crop id, not caller label | Yes |
| Decay runs on the Night cadence | Yes: agronomy Night branch only |
| Decay writes persisted grade and loss | Yes: grade, `storageLossPct`, `chillingPct`, `valueCents` |
| Decay writes quantity | No for produce (value-only) |
| Cool/humid reading reduces loss | Yes through `produceHoldingLoss` temp/RH terms |
| Linked cooler temperature applied | No (PRD-01) |
| `protect_clamp` affects produce decay | No (PRD-02) |
| Produce row in consolidated observation | No (PRD-03) |
| Decayed grade prices at every outlet | Yes: `effectiveGradeForLot` + `GRADE_DISCOUNTS` |
| Decayed value reaches NAV | Yes: inventory value read by `computeNav` |
| Paired clamp counterfactual exists | No (PRD-05) |

## Not verified

- Exact value and price delta for a warm versus cool held lot.
- Whether the path-dependent diff in `advanceStoredCropQuality` produces a visibly wrong
  loss after a holding-temperature change; no runtime probe.
- Any end-to-end claim about `hold_produce` or `protect_clamp` in a live season.
