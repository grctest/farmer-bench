# Profit (fixed seed)

No contractor-only driver exists; the published scripted driver owns machines and is unprofitable on all three reference seeds. Viability of an all-contractor season is therefore not demonstrated.

- **S** `docs/reference/scripted-year-baseline.json` records seed 1 `profitCents:-20,105,289`, seed 2 `−26,548,381`, seed 3 `−13,077,812`, all `profitable:false`, opening NAV 35,181,000¢; `README.md:3–5` matches. `scripts/check-reference-year.ts` checks the published flags against recomputed profit, so false profitability fails closed.
- **R** `runScriptedFarmYear('1')` → `finalHash:6049230ff66fb467…`, `navCents:15,075,711`, `soldCropLots:1`; seed 2 → `5d97fa920e95b0df…`, `navCents:8,632,619`. Both hashes match the committed baseline prefix, so the published artifact reproduces on this tree.
- **R** seed-1 no-op CLI run: `{steps:1460, finalHash:'26d5020f7abf0…', navCents:12,083,605}`; dispatcher-driven no-op with score: `profitCents:-23,097,395`, `bankruptcyReason:null`, `cashCents:9,038,311`. This is the score floor reference, not a contractor result.
- **S** no `contractor_only_year` driver is registered in `src/farmbench/runner/lifecycle-drivers.ts` / `scenario-library.ts` (grep over current tree). Finding CG-6 (Medium): add a deterministic all-contractor driver and reference band before making any profitability claim.

Verdict: contractor quotes are payable and the market does not go arbitrarily expensive, but a fixed-seed all-contractor season cannot be scored as viable from the shipped artifacts.
