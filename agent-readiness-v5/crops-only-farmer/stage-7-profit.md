# Stage 7 — Profit

## Intent

A fixed-seed, 365-day crops-only strategy must produce a positive margin after seed, fertilizer, crop protection, fuel, drying, freight, handling, marketing friction, rent, upkeep and any insurance/FSA costs. Design references: `lat.md/validity-evidence#Baselines`, `lat.md/finance#Ledger`, `lat.md/scoring#NAV and outcomes`, and `lat.md/enterprise-economics#Upkeep, insurance, and lending`.

## Runtime results

All runs used seed `1` and exactly 1,460 phase ticks.

| Run | Opening NAV | Terminal NAV | Profit | What it proves |
|---|---:|---:|---:|---|
| Shipped `crops_only` | 21,086,000¢ | 16,179,536¢ | **−4,906,464¢** | The canonical multi-field crops-only driver is unprofitable. |
| Shipped `scripted_farm_year` | 21,134,000¢ | 20,663,327¢ | **−470,673¢** | Current reference seed 1 is unprofitable; includes layer/off-farm activity, so not persona-pure. |
| Full-cost standard crop probe | 21,086,000¢ | 16,820,875¢ | **−4,265,125¢** | A real seed/fertilizer/chemical/water/drying/direct-sale crop year is unprofitable before freight. |
| Full-cost `realism_v1` crop probe | 21,086,000¢ | 22,302,158¢ | **+1,216,158¢ raw** | Not valid evidence: seed remains double-counted, zone reporting is incomplete and no freight occurred. |

The full-cost standard probe used one 40-acre `corn_early` field, purchased seed, 150 lb/ac nitrogen, crop protection, a water right, set `no_till`, scouted, attempted irrigation, harvested with traffic override, dried and direct-sold. It was a reasonable strategy probe, not an exhaustive optimizer; it does not prove that no possible standard strategy can profit. It does prove that the canonical driver and this fully costed public-tool strategy do not meet the requested positive-margin bar.

## Standard cost breakdown

Ledger debit balances from the full-cost standard probe:

| Account | Cents |
|---|---:|
| Seed | 1,206,000 |
| Fertilizer | 297,000 |
| Crop protection | 111,000 |
| Fuel | 57,893 |
| Repairs | 714,065 |
| Storage/drying | 22,206 |
| Marketing/friction | 50,069 |
| Land/water right | 282,000 |
| Rent | 108,000 |
| Taxes | 0 |
| Insurance | 0 |
| Crop sales | 896,049 |

No insurance or FSA program was enrolled, so those costs are zero rather than omitted. Freight and elevator handling are **not included**, because the legitimate haul path crashes before completion. Adding them would not improve the standard result.

The large repair/upkeep charge and low realized yield show that calibration and operations both matter. A better machine-service and irrigation schedule might improve margin, but the current benchmark provides no demonstrated positive standard crop-only year.

## V5-03 — Critical — PARTIAL/still-open — no positive standard crops-only season

The shipped `crops_only` driver loses 4,906,464¢. The costed standard probe loses 4,265,125¢ before freight. The published scripted seed 1 remains unprofitable.

**Fix.**

1. Fix V5-01, V5-02, V5-04, V5-05, V5-07 and V5-08 so the measured year uses real logistics and non-exploitable costs.
2. Re-run a crop-only driver with actual seed/fertilizer inputs, machine service, drying, haul, elevator settlement and explicit insurance/FSA choices.
3. Calibrate yield, fixed costs, household draw, rent and machinery upkeep against defensible external data. Do not insert arbitrary local constants.
4. Publish a crops-only reference artifact and band through the sanctioned reference scripts, with bidirectional profitability-flag checks.

## V5-16 — Medium — NEW — published prose and reference artifact disagree

The current artifact `docs/reference/scripted-year-baseline.json:14` reports:

- seed 1: −470,673¢;
- seed 2: +883,993¢;
- seed 3: +1,511,275¢.

Root `README.md:3` and `lat.md/validity-evidence.md:11` still report −478,835 / +945,707 / +1,469,650¢. The runtime seed-1 final hash exactly matched the artifact, so the artifact is the current executable truth.

**Fix.** Update the prose from the artifact or regenerate both through one script. Add a documentation-vs-artifact check so W4 remediation cannot leave stale published numbers.

## Profitability verdict

**No positive standard crops-only margin is demonstrated, and the required freight-inclusive result cannot be verified because haul completion crashes.** The raw realism positive is not trustworthy until seed accounting, zone observability/provenance and logistics are fixed. Seeds 2–3 of the broader scripted driver are profitable, but that does not establish profitability for the narrow persona.
