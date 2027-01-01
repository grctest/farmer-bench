# Stage 7 — Profit

> **Pre-remediation audit snapshot (2026-12-29).** Current status: all open findings are implemented and verified — see [findings-and-fixes.md](findings-and-fixes.md#implementation-status). The evidence below is preserved as the original audit.

Question: compare skilled, under-skilled, repeated, skipped and complicated
procedures through welfare, production, sale access, cash and NAV.

## Evidence matrix

| Path | Welfare | Sale access | Cash | NAV | Evidence class |
|---|---|---|---|---|---|
| Skilled (owner or qualified hand) | +1..2 health, procedureScore +0.05/record | unchanged (not a gate) | −cost/head | +healthRatio (clamped) | `source-verified` |
| Under-skilled | unchanged | unchanged | 0 (refused) | unchanged | `source-verified` |
| Repeated | same per record, capped at 20; one/day/procedure | unchanged | −cost/head each | unchanged after health clamp | `source-verified` |
| Skipped | procedurePoints 0, multiplier 1.0 | unchanged | 0 | unchanged | `source-verified` |
| Complicated | −(5−welfareDelta) health; score −0.12 | sale blocked 56 ticks by withdrawal | −1.5× cost/head | −healthRatio | `source-verified` |

## Per-head arithmetic (source-derived)

Prices are from `src/farmbench/catalog/data/animals/animals.json`
(`purchase_price_cents_per_head`): dairy `200,000` c ($2,000), beef calf
`150,000` c ($1,500), feedlot `120,000` c ($1,200), swine `30,000` c ($300),
sheep `25,000` c ($250), layer `350` c ($3.50).

- Procedure cost is `ROUTINE_PROCEDURES[id].costCents * max(1, head)`:
  dehorn 2,200 c, castrate 1,800 c, tag_id 600 c, hoof_trim 1,400 c, dental
  900 c per head (total 6,900 c for one of each). A complication adds 50 %.
- Clean-history score starts at 0.5 (`procedureSaleMultiplier = 1.00`). Each
  clean record adds +0.05 (capped at 1.0), each complication −0.12. The sale
  multiplier at the cap is `0.97 + 1.00 * 0.06 = 1.03` — a **3 % ceiling**, and
  it needs **ten clean records**.
- The cheapest way to reach the cap is 10 × `tag_id` = `10 * 600 = 6,000` c
  ($60/head). At the cap that earns 3 %: $60 on a $2,000 dairy cow (break-even
  before the welfare effect), $45 on a $1,500 beef calf, $9 on a $300 sow,
  $7.50 on a $250 ewe, $0.105 on a $3.50 layer bird. Anything cheaper than a
  10-record cap (`dehorn` 2,200 c, etc.) is strictly loss-making on the premium
  alone.
- Welfare adds `round((procedureScore - 0.5) * 6)` points (max +3). That only
  helps once the herd's welfare score sits near or above the 65 premium floor:
  a 3-point shift there is worth roughly +0.7 % (`8 % * 3/35`). Even adding
  that side-effect, the five-procedure cycle ($69/head) is a net loss for every
  species.
- NAV: `livestockNavValueCents` reads `healthPct`. A procedure's `+1..2` health
  is clamped at 100, so on a healthy bought herd it yields no NAV gain; on a
  sick herd it raises the health factor by 1–2 %, which is still smaller than
  the fee.

## Comparison

- **Skilled vs under-skilled:** under-skilled returns `SKILL_TOO_LOW`/`OPERATOR_NOT_QUALIFIED`
  before any cash moves, so it is lossless; skilled costs money for a bounded
  premium.
- **Repeated:** the per-day duplicate guard (`alreadyRecorded`) and the 20-record
  ring limit the upside to the 1.03 multiplier; repeats beyond that only burn
  cash.
- **Skipped:** multiplier 1.0 and welfare 0 — economically identical to a
  healthy-neutral pass, with no sale penalty.
- **Complicated:** the 56-tick withdrawal costs the option to sell for 14 days
  plus 50 % extra fee and −5 health; economically the worst branch.

## Economic conclusion

**Not viable as a standalone 365-day profit strategy (source-derived).** The
target procedures are compliance improving but not sale prerequisites; the
maximum clean-history premium is 3 % of a head's price, while the per-head fee
is 6–22 dollars and the cheapest cap requires $60/head. On the opening farm
only `tag_id` applies (the herd is `layer`) and even that is deeply negative at
$6/head against a $3.50 bird. The procedure tech tree has **technical support
but no standalone economic edge** on the shipped prices. No fixed-seed 365-day
run was executed; no seed-1 profitability claim is made.

