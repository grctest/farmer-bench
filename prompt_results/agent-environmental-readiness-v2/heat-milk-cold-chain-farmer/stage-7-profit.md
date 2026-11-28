# Stage 7 — Profit (heat–milk cold chain)

## Intent

`lat.md/enterprise-economics.md` and the remediation docs require a fixed-seed paired comparison showing that cold-chain management moves NAV or cash relative to neglect.

## Verified implementation

- `lifecycle-drivers-environmental.ts:820-830` declares the `heat-milk-cold-chain-farmer` lens with arms `['cold-chain', 'broken-chain']`, priced seam `milk lot value`, metric `nav`. `source-verified`.
- The lens id is present in the committed reference artifact `docs/reference/scripted-year-baseline.json` (one entry). `committed-artifact`.
- `scenario-library.ts#runLensCounterfactual` runs careful-vs-control and requires a strictly positive delta; seed choice falls back to seed 3 because all three published attempts are unprofitable (`lat.md/environmental-sales-remediation.md#NAV and counterfactual evidence`). `committed-artifact`.

## Verdict

**Works.** The prior "no published cold-chain profit counterfactual" finding is resolved. Profitability is graded as a *relative* steward advantage on an unprofitable baseline, not an absolute profitable-year claim — that is a harness-wide calibration policy, not a cold-chain defect.

## Residual

No realized dump-loss cents readout in `get_dairy_status`; the agent can infer the loss from the sale result but cannot see it as a dedicated counter. Kept out of the ranked findings here because the paired lens already publishes the delta.
