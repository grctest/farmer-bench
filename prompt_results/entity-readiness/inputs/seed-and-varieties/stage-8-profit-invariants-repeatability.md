# Stage 8 — Profit, invariants and repeatability

Goal: reconcile seed cost vs yield, repeat a season, confirm invariants.

## Evidence matrix

| Item | Symbol (file:line) | Evidence |
|---|---|---|
| Seed cost from catalog | `seed.json`; `input-market.ts:661-668`, `:812-831` | source-verified |
| Bulk discounts | `input-market.ts:669-671`, `:803-811` | source-verified |
| Saved-seed discount | `input-market.ts:820-831` | source-verified |
| Population → yield | `crop-completion.ts:1035-1043` | source-verified |
| Variety → yield | `crop-completion.ts:1049` | source-verified |
| Stand invariants | `state/invariants.ts:985-987` | source-verified |
| Second-season persistence | no runtime probe | not verified |

## Assessment

Costs are state-derived and benefits reach yield, but no per-SKU economic attribution exists and second-season persistence was not probed. Stage verdict: **partially functional / not economically verifiable**.
