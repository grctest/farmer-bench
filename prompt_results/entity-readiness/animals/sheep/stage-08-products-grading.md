# Stage 8 - Products and quality grading: wool and lamb

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `sell_product` (lamb, wool), `send_to_processing`, `husbandry_task shear` | source-verified | pass |
| Reachable | One clip per year by `woolLastShearYearIndex` | source-verified | pass |
| Executed | `shearWool` takes the annual clip into a saleable lot; `harvestApiary`-style duplicate paths share the gate | source-verified | pass |
| Effective | 3.5 kg/head, 113c/lb, fleece graded by `woolGradeForHerd` | source-verified | pass |
| Observable | Wool grade on the lot; sale gate | source-verified | pass |
| Settled | A second shear in the same year yields nothing | source-verified (year gate) | pass |

**Verdict.** Partial: the annual-shear gate and published wool economics are live; realized clip value was not re-probed.
