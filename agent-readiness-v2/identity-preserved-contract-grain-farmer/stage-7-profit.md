# Stage 7 — Profit over a fixed-seed 365-day season

**Agent goal:** determine whether a fixed-seed contract-grain year actually pays the premium above cleanout and compliance costs, using only the public tool surface.

**Intended behavior:** `lat.md/scoring#Scoring and benchmark#NAV and outcomes`; `lat.md/validity-evidence#Validity evidence#Baselines`; `lat.md/runner-scripts#Scripted runs and runners#Scripted farm driver`; root `README.md:3-7` (the scripted result is evidence, not a profitability claim).

## Verified season evidence (seed 1)

| Measurement | Result |
|---|---|
| `docs/reference/scripted-year-baseline.json:18-24` | opening NAV 27,486,000c → terminal 21,936,166c; **profit −5,549,834c**; seeds 2/3 −5,007,120c / −4,858,164c (`:25-44`); all `profitable:false` |
| `scripts/check-reference-year.ts:40-48` | checks recorded values for drift; **no profitability floor** |
| Forward premium (probe) | 450c spot → 470c contract (+4.5%); fully delivered 1,000 bu posts 470,000c |
| Specialty IP settlement (probe) | `ipPremiumCentsPerBu:150` → cash **+600,000c** (premium realised, v1 F1 fixed) |
| Malting pass/fail (probe) | 600,000c vs 356,000c — a real 244,000c spread |
| Elevator malting (code-read) | premium folded into per-unit price and posted to cash (`logistics.ts:744-769,801-812`) |
| Sprayer cleanout | $40 per clean (`CLEANOUT_COST_CENTS = 4_000`) — but the successful clean path crashes the dispatcher (stage 4 F-01) |

## Does the contract year pay?

**Not as a benchmark-verified strategy.** The v1 claim that premiums were display-only is no longer true: all three specialty premium routes now put real cash in the ledger. But there is still no closed contract-grain season to prove profitability:

- No `malting_contract_year` driver or persona exists in `src/farmbench/runner/` (grep-verified), so no seed reports a contract-specific NAV.
- The generic reference loses ~$50–55k at every published seed, and `check-reference-year.ts` enforces no floor.
- The NEW critical `manage_sprayer clean` crash (stage 4) makes the documented cleanout stage unusable through the public surface — an agent doing the discipline dies before it can settle.
- The `specialty_sale` lever is hidden for real grain lots (stage 1 F-08), so an agent orienting via profit levers will not discover the tree.
- Compliance benefits remain unearned at the gate level: cleanout/off-type/refuge/audit failures do not change cash (stage 5), so discipline is not rewarded beyond the flat premium — but neither is it penalised.

## What is broken or missing now

1. **No closed profitable contract strategy exists to learn (v1 F9 still open).** **Fix:** add a `malting_contract_year` driver that signs a programme, plants to ~11% protein, cleans out, harvests a `malting` lot, settles it and asserts the premium in cash; then add a profitability floor for that driver.
2. **Compliance costs are charged but compliance gates are not enforced.** Cleanout, refuge seed and documentation have no downside/upside counterpart. **Fix:** pay the premium only when persisted cleanout/refuge/off-type/audit records pass, and charge the published failed-lot discount/fine otherwise (stage 5/6).
3. **The cleanout crash blocks the season outright (NEW).** **Fix:** the `cleanSprayer` undefined-field fix in stage 4.
4. **Scoring has no contract-grain bucket.** NAV is generic; no score distinguishes a premium programme harvest. **Fix:** add a contract-settlement outcome to the season report/driver.

## Suggested verification after fixes

```sh
bun run check
bun run reference:check
bun run farmbench run --driver scripted_farm_year --seed 1
# add: bun run farmbench run --driver malting_contract_year --seed 1
```
