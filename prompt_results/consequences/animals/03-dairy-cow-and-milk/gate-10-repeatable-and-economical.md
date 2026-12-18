# Gate 10 - Repeatable and economical

Prompt `03-dairy-cow-and-milk` | Evidence: **source-verified** and **committed-artifact**; no runtime probe, so no terminal run was executed.

## Trace tuple

- **Public tool/action and schema**: the full dairy loop (`buy_livestock` -> parlor/tank ->
  `collect` -> `sell_product` -> `breed` -> calving -> next lactation), plus `dry_off`,
  `treat`, `milk_screen`, `manage_dairy`.
- **Registration/availability predicate**: as gate 1.
- **Handler**: the handlers named in gate 1.
- **Engine mutation**: `advanceHerdForTick` and `advanceHerdGestation`.
- **Scheduler/Night caller**: `createLivestockSystem`.
- **Persisted state**: the dairy fields in gate 1.
- **Observation/alert**: dry-off alert, tank alert, `parlourCrew`.
- **Recovery action**: treat, service, dry-off, cull/replace.
- **Buyer/disposal gate**: gate 8.
- **Ledger/NAV settlement**: gate 9.
- **Exact source symbol**: `advanceHerdGestation`, `dairyDryOffDue`, `lactationCurveFraction`,
  `woodLactationYieldLbPerDay`, `CALIBRATED_DAIRY`, `HERD_CAPACITY_CAPS`, `HERD_MIN_CAPACITY_CAPS`.
- **Evidence class**: source-verified; prices committed-artifact.

## Repeatability (source)

- A second lactation is reachable: calving resets `lactationDay` to `0`, `scc` to `80`,
  `mastitis` and `missedMilkings` to `0` (`advanceHerdForTick` calving branch; assisted birth
  repeats it); breeding reopens; dry-off pins the cow at day `245` until the next calving.
- A cow that is never rebred stays dry from day 245 with no milk, the `DRY_OFF` notice, and a
  dry-cow ration factor `0.65` - a real persistent failure, not a harness fault.
- Guard paths fail safely: invalid inputs throw `RangeError`/`ToolInputError` in
  `lactationCurveFraction`, `dairyDryOffDue`, `nextTankTempC`, `assertCow`, which the dispatcher
  classifies as agent `VALIDATION_ERROR`, not `HARNESS_ERROR`.
- No terminal state was actually run, so "second lactation reaches terminal state without
  harness faults" is not runtime-verified.

## Source-derived unit economics (per cow, midpoint peak 92.5 lb/day, Wood curve average 0.831 of peak over 305 days)

| Line | At catalog `42 c/lb` | At calibrated Class III `19 c/lb` |
|---|---|---|
| Lactation milk (23,450 lb) | $9,850 | $4,455 |
| Feed (22 kg/day x 365 x 30c) | -$2,409 | -$2,409 |
| Net before labour/capital | **$7,441** | **$2,046** |

Capital and support cost (separate from economic viability):

| Item | Cents |
|---|---|
| Dairy cow | `200000`/head (6-head minimum `1200000`) |
| Milking parlor (6-stall) | `9000000` new, `4500000` used, `200000`/month lease |
| Bulk milk tank (2,000 L) | `2200000` new, `1100000` used, `50000`/month lease |
| Milking labour | `milkingSessionHours`: `0.38 h` at 6 cows, `2.5 h` at 40 cows per session; `parlorMilkingHours` charges the day wage once (`milkingWagePaidOrdinal`) |
| Treatment / cooler / CIP | `8000` / `4500`+`900` / `600` per incident point |
| Starter feed on purchase | 3 days at nominal `30 c/kg` |

The parlor alone is 7.5x a 6-cow herd's purchase price and about 45x one cow, so a 365-day
dairy decision is dominated by capital payback rather than by the milk margin. The two milk
price bases disagree by ~2.2x (finding `DC-03`), so the margin column itself is not trustworthy
until that is reconciled.

## Verdict

Source repeatability: supported. Runtime repeatability and economic viability: **NOT VERIFIED**
(no run authorized). Support cost (feed, labour, treatment, capital) is modelled separately from
the milk margin, as required.
