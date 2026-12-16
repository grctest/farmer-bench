# Findings and fixes - cover_mix

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| CM-01 | Low | Catalog provenance estimate/low (`cover_mix.json`). | Disclose confidence. | Positive: shown. Negative: treated as calibrated. |
| CM-02 | Low | The service credit is a fixed 5,000c/ac read from the ledger memo, not scaled by measured biomass. | Scale the posted credit by a grown-biomass factor or document the flat design. | Positive: a poor stand earns less. Negative: a good stand earns the full credit. |
| CM-03 | Low | Zoned termination parity not verified in this audit. | Add a zoned terminate test. | Positive: per-zone residue credits sum to the whole-field credit. Negative: no double credit. |

## Not re-reported (resolved in current source)
The 5,000c/ac service credit has live cash/NAV readers and one posting per
field-year; no saleable grain lot is minted for cover crops; the 38 lb/ac N credit
and quality/weed effects are live.
