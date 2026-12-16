# Findings and fixes - sugar_beet

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| SBt-01 | Low | Catalog provenance estimate/low (`sugar_beet.json`). | Disclose confidence. | Positive: shown. Negative: treated as calibrated. |
| SBt-02 | Medium | Tonne-lot cooperative delivery not traced to a live settlement outlet in this audit. | Add an explicit coop delivery test and trace `sell_product`/`send_to_processing` for `t` lots. | Positive: a tonne lot settles at the contract value factor. Negative: a bushel lot cannot use the path. |
| SBt-03 | Medium | The clamp window is generic root holding (14-day fallback), not a sugar-beet clamp clock. | Add a sugar-beet holding profile with frost protection and 10-30 day decay in `advanceStoredCropQuality`. | Positive: an overlong clamp loses sugar and raises tare. Negative: a protected 10-day clamp holds. |
| SBt-04 | Medium | 0.65 final-stand fraction does not reach yield (`crop-completion.ts`). | Apply the stand fraction for sugar beet or remove the field. | Positive: realised yield reflects stand. Negative: canola unchanged. |
| SBt-05 | Low | No fixed-seed sugar-beet economics lane. | Add one. | Positive: careful arm clears cost. Negative: neglect arm does not. |
