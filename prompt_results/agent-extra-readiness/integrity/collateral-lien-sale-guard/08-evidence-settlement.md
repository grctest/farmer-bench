# 08 — Evidence and settlement

## Year-scale evidence available

- Committed seed-1 reference: `docs/reference/scripted-year-baseline.json` (`days: 365`, seeds `1,2,3`; seed 1 `outcome: completed`, `openingNavCents: 35110638`, `terminalNavCents: 12064668`, `finalHash 362bcd64…`). It is produced by `bun run reference:year` (`lat.md/runner-scripts.md`). It does **not** exercise `pledge_collateral`, `sell_product`-lien refusals, or the covenant check, so it cannot confirm the lien loop directly.
- A full 365-day live dispatcher year was not run (roughly 10 s per simulated day in this environment). This limitation is recorded in [verification.md](verification.md).

## Fixed-seed runtime evidence (seed 1)

| Guarantee | Evidence | Result |
|---|---|---|
| A pledged asset is visible to the agent | `get_lender_status` → `pledgedCollateral`/`pledgedCollateralIds` | pass |
| A pledged asset cannot be sold | `sell_product` → `SALE_REQUIRES_LIEN_RELEASE`, no state/cash change | pass |
| The guard gates a real sales handler | 15+ live call sites; 19 passing unit tests covering direct, product, elevator, forced-sale disposal | pass |
| Lien release requires a payoff | `release_lien` before payoff refused; after `pay_off_lien` it succeeds | pass |
| Covenant breach detected on live state | `checkLenderCovenants` at day 306 detects `insurance_maintained`; live caller `covenantsNight` ← `finance-system.ts:190` | pass |
| Remedy moves cash and posts the ledger | `POST-000002` 25,000 c `professional_fees`/`cash`, cash 10000000 → 9975000 | pass |
| Cure window is idempotent | day 307: 0 cash delta, 0 postings | pass |
| Default after cure day | day 314: `covenant_default:0`, `COVENANT_DEFAULT` notice | pass |
| Rate step-up affects the charged rate | stored and read, but band-clamped at 875 bps on this baseline | inert on baseline (F6) |

## Final outcome

The narrow lens holds end-to-end: a pledged asset is blocked from every sale outlet until a payoff-gated lien release, and a covenant breach debits cash through a real balanced ledger posting. The gaps are secondary: no per-lot lien badge on inventory readouts, a dead `no_collateral_sale_without_consent` marker writer, a dead memo-only lien-lock branch, and a rate step-up that is masked by the calibrated rate band on the seed-1 baseline.
