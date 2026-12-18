# Stage 8 - Settlement and evidence

- **Status: partial.** On a fixed seed the value lands in cash and NAV immediately for both tools - not cosmetic - but no committed 365-day artifact exercises `sell_structure`, and no 365-day run can be trusted while the build/sell arbitrage exists.
- Evidence: **source** + **probe** (`--seed 1`) + **artifact** (`docs/reference/scripted-year-baseline.json`).

## What was run

Per the operator's compute constraint, no fresh 365-day run was executed. The evidence is the committed 365-day reference artifact plus short dispatcher probes on seed 1:

- Committed 365-day scripted attempts (all 365 days, `allFields`): seed 1 profit -23,045,970c, seed 2 -27,508,202c, seed 3 -16,597,981c, all `completed`, `harvestedCropLots: 0`. The artifact is the committed baseline and was not re-verified here (the `reference:check` harness is test-like and was not run); its opening NAV (35,110,638) differs from the current opening (22,511,000), so treat the numbers as committed evidence of the 365-day shape, not of current physics.
- Committed `structure_land_sale` mechanic scenario: `sell_land OK`, `targetValueFlowCents 4,900,000`, `ledgerBalanced: true`, profit -99,800c (the two closing costs).
- Fresh probe (same scenario): outcome `completed`, NAV 27,356,178, cash flow 4,900,000, ledger balanced, `sell_land OK`, final hash `2c882107efecc72931c75d086d33b66ee32db304fd7002ea39dcda2b4a386f72`.
- Fresh structure probe: barn sale cash +2,410,000, NAV -90,000 (fee-only), structures bucket -3,571,429 with the condition write-down reabsorbed.

## Does the value land?

| Seam | Cash | Receivable | NAV | Buyer standing |
|---|---|---|---|---|
| `sell_structure` | yes (+2,410,000) | none created | yes (-90,000 fee-only) | unchanged (no buyer) |
| `sell_land` | yes (+6,297,480) | none created | yes (land bucket -6,426,000, cash +6,297,480) | unchanged (no buyer) |

Both are real state mutations, not notices. Forced-liquidation NAV also prices both (structures 0.5, land 0.9), so a holding-vs-forced reconciliation attributes the sale.

## What is broken or missing

1. **No 365-day structure evidence.** The committed reference covers `sell_land` only; `SALES_MECHANIC_SCENARIOS` has `structure_land_sale` but no structure-sale scenario, and the scripted year driver never calls `sell_structure` (grep of `src/farmbench/runner` finds no `sell_structure`). The structure leg's long-horizon evidence rests entirely on the short probes above.
2. **The year is dominated by an exploit, not by farming.** With a hired hand, build/sell repeats at +410,000c per two calls; the opening grain-bin cycle is +7,067,000c. Any AI attempt that discovers it invalidates comparison, and no V6 exploit bot covers structure flips (`src/farmbench/validity` has no structure probe).
3. **Disposal is incomplete over a year.** A pasture lease on a sold parcel keeps billing two installments a year (857,500c/year in the probe); an infrastructure asset outlives its bin; a pond outlives its structure. Over 365 days these accumulate, and the NAV structures bucket keeps pricing assets with no outlet.
4. **The reference year shows no harvested crop lots**, so it is not evidence that a crop season is profitable; it only shows the sales mechanics under the scripted driver. That is why the mechanic scenarios, not the year attempts, are the right evidence for this lens.

## Fix

- Add a committed structure-sale mechanic scenario (build -> sell -> rebuild) and include it in `SALES_MECHANIC_CORE_SCENARIOS`; record its cash/NAV delta in the reference artifact.
- Fix the build/sell pricing (F51-01) and add a structure-flip exploit bot before any AI season is scored.
- Clear or refuse field-bound seams on land sale (F51-04) and dispose linked infrastructure assets on structure sale (F51-03), then re-run the reference year.
