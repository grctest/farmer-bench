# Stage 2 — Lines: are the published yields, costs, prices and shelf lives real?

## What the docs promise

`lat.md/crop-operations.md` § *Value-added processing* says `PROCESSING_LINES` publishes cheese,
butter, canning, freezing, curing, bouquet, wreath and dried-flower profiles with **yield, capacity,
labour, energy and shelf life**, and that `processValueAddedBatch` consumes a raw kg lot through the
line while `buildProcessingLine` posts capital and appends a NAV-bearing structure.

## What the code does

`src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` (`:56-196`) is a frozen literal
table of eight profiles. Every field has a live consumer:

| Field | Live consumer |
|---|---|
| `capitalCents` | `buildProcessingLine` ledger debit (`:755-775`) |
| `capacityKgPerDay` | `processValueAddedBatch` remaining capacity (`:956-960`), structure capacity (`:779`), status |
| `labourMinutesPerKg` | labour charge at `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE` (`:1019-1023`, `:398`) |
| `energyCentsPerKg` | energy charge (`:1024`) |
| `yieldRatio` | `outputKg` (`:1011`) |
| `shelfLifeDays` | batch shelf life (`:1074-1075`) and every expiry read |
| `grade` | output-lot grade (`:1120-1125`) |
| `inputProductId` / `inputAliases` | intake gate (`:921-930`) |
| `salePriceCentsPerKg` | `finishedGoodPriceCentsPerKg` → sale, status, observation (`:206-214`) |
| `label` | notices and status (`:762`, registry `:221`) |

The probe (`PROBE line-economics`) derives per **input** kg:

| line | yield | price/kg out | revenue | variable cost | margin before raw | capital | payback days (margin × capacity, before raw) |
|---|---|---|---|---|---|---|---|
| cheese | 0.11 | 8,500 | 935.0 | 870 | **+65.0** | 9.0M | ≈ 1,154 |
| butter | 0.045 | 9,500 | 427.5 | 485 | **−57.5** | 4.5M | never |
| canning | 0.90 | 1,200 | 1,080.0 | 660 | +420.0 | 3.2M | ≈ 32 |
| freezing | 0.97 | 1,500 | 1,455.0 | 630 | +825.0 | 5.6M | ≈ 23 |
| curing | 0.72 | 3,000 | 2,160.0 | 1,090 | +1,070.0 | 6.8M | ≈ 71 |
| bouquet | 0.92 | 4,200 | 3,864.0 | 1,060 | +2,804.0 | 1.8M | ≈ 4 |
| wreath | 0.85 | 3,600 | 3,060.0 | 1,415 | +1,645.0 | 1.5M | ≈ 8 |
| dried_flowers | 0.35 | 5,800 | 2,030.0 | 770 | +1,260.0 | 1.2M | ≈ 5 |

## What works

- The table is genuinely live and complete: no field is advisory-only, capacity is enforced per
  line per day, and the same numbers feed processing, sale, status and observation.
- `buildProcessingLine` posts real capital, appends a structure that NAV prices, and refuses a
  repeat kind with `ALREADY_INSTALLED` (`:749-751`) and a seventh line with `RECORD_CAP_EXCEEDED`
  (`:752-754`).
- `processValueAddedBatch` honours unit conversions, aliases, daily capacity, batch caps and the
  cash/provenance gates (`:887-1190`).

## What is broken or missing for an AI agent

1. **Butter cannot make money.** At the published 0.045 yield, 9,500c/kg price, 9 min/kg labour at
   25c/min and 260c/kg energy, one input kg returns 427.5c and costs 485c. Even if the milk were
   free, running the 4.5M-cent line destroys 57.5c per kg (at 180 kg/day: −10,350c/day). The code
   comment claims each price "recover[s] the raw input plus labour/energy … leaving a modest
   margin" (`:49-54`); butter contradicts that claim.
2. **The register is uncalibrated and untracked.** No `cheese`/`butter`/`canning`/… row exists in
   `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER`,
   `src/farmbench/catalog/source-register.ts#SOURCE_REGISTER` or
   `src/farmbench/validity/calibration.ts#CALIBRATION_BANDS`. The prices are engine literals with no
   source, tolerance or calibration band, unlike fish, honey or grain prices.
3. **The line spread is implausible.** With the same "modest margin" claim, the capital payback
   ranges from ~4 days (bouquet) to ~1,154 days (cheese) before raw inputs; charging milk at the
   probe's 50c/kg pushes cheese past 5,000 days. A 365-day run can pay
   back a flower line many times over and can never pay back a cheese line from margin alone.
4. **Six-line cap vs eight published lines.** `MAX_PROCESSING_LINES = 6` (`:288`) with no exit path
   (see [04-sale-tool.md](04-sale-tool.md)) makes the choice permanent for the whole run.

## Fixes

- Recalibrate `butter.salePriceCentsPerKg`/`yieldRatio`/costs so the line is at least break-even at
  the catalog raw-milk value, and add a unit-calibration band per line.
- Move the register to catalog JSON (or `PROVISIONAL_REGISTER` with `sourceId`s) so a price edit is
  data, not a code change; add `CALIBRATION_BANDS` entries with tolerances.
- Re-derive the line set from one gross-margin target instead of per-line hand values.
