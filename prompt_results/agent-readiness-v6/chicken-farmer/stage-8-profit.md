# Stage 8 - Profit

**Verdict: Not verifiable**

There is no fixed-seed poultry-only 365-day margin in the repository, and this audit was not authorized to run one. Technical support is established (the loop exists, settles and repeats). Economic viability for this persona is **not established**: neither generic reference profitability nor source arithmetic proves a runtime result.

## Persona and horizon

- Seed `chicken-farmer-audit-2026` (recorded, **not run**), ruleset `realism_v1`, standard opening (`buildStartingState`: 60 layers, 10,000,000c cash, layer ration and bedding), horizon 365 days / 1,460 ticks.
- A second cycle is planned from source: process or sell the flock out, then `buy_livestock` a fresh flock and `manage_poultry action=register` again (a fresh herd id gets a fresh seeded batch); or keep the herd and hatch a new cohort through `set_eggs`/`place`.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| No poultry-only lifecycle driver or committed poultry-only baseline exists | committed-artifact (absence) | `src/farmbench/runner/lifecycle-drivers.ts#LIFECYCLE_DRIVERS`; `docs/reference/scripted-year-baseline.json` is the mixed scripted year |
| The mixed scripted reference year is unprofitable on its published seeds | committed-artifact | `docs/reference/scripted-year-baseline.json` (prior audit lead; not re-published here as proof of the persona) |
| Cash, receivables, inventory and herd value settle through one ledger; scoring reads ledger-derived balances | source-verified | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`; `src/farmbench/engine/scoring.ts#scoreFarmRun` |
| Livestock, feed reserve and inventory are included in NAV | source-verified | `src/farmbench/engine/scoring.ts` (livestock/feed lines 777 and surrounding NAV buckets) |
| Bankruptcy is one shared terminal authority (`loan_default`, `payment_failure_cascade`, `insolvent`, `persistent_negative_cash`) | source-verified | `src/farmbench/engine/scoring.ts#bankruptcyReason` |
| Year boundary is handled by absolute ordinals (`yearIndex*365 + day`) in the poultry, batch and movement math | source-verified | `src/farmbench/engine/poultry.ts#dateFromOrdinal`, `#layerAgeFactor`; `src/farmbench/engine/livestock-movements.ts#movementPage` |
| The poultry seam invariants run after every commit | source-verified | `src/farmbench/engine/state/invariants.ts` (lines 162-164) |
| No runtime 365-day run was executed | runtime-probed: none | This audit's operator constraint |

## Source-derived budgets (assumptions stated; **not** runtime evidence)

Assumptions: catalog base prices (eggs 320c/dozen, layer ration 38c/kg, spent hens 150c/head, meat chicken 130c/lb), full feed and water, grade A, no mortality, no labour or bedding cost, 365 days.

### Layer flock

| Item | Per head-year | 60 head | 1,500 head |
|---|---|---|---|
| Eggs (0.85/day x 365 / 12 x 320c) | 8,271c | 496,260c | 12,406,500c |
| Feed (0.11 kg/day x 365 x 38c) | 1,526c | 91,530c | 2,288,250c |
| **Gross margin before mortality/labour/bedding** | **6,745c** | **404,730c** | **10,118,250c** |

A registered flock multiplies the egg leg by `layerProductionFactor` (0.85 at registration, 1.0 at peak, 0.6 floor later) plus the egg-sale shell multiplier, so it earns less than the unregistered row in every year-1 period except the peak. This is a ceiling, not a forecast: mortality (calibrated 0.0002/day plus health terms), water quality, bedding, and disease all reduce it.

### Broiler batch (300 head, 3.5 kg at market)

| Item | Process -> `sell_product` | `send_to_processing` |
|---|---|---|
| Revenue per bird | 1,003c (live lb x 130c) | 722c (72% dressing x 130c) |
| Feed per bird (6.3 kg x 38c) | 239c | 239c |
| Purchase per bird | 400c | 400c |
| **Margin per bird before mortality/labour/transport** | **~364c** | **~83c** |
| **Per 300-bird batch** | **~109,200c** | **~24,900c** |

Hatchery-born chicks cost ~141c (120c egg / 0.85 fertility) instead of 400c, improving either margin; but a placed chick starts at day 0 and must grow 63+ days, and housing caps apply.

## Repeatability and terminal state

- **Second cycle (layers):** a fresh purchase after the old herd is emptied creates a new herd id (`allocateHerdId` high-water), and `register` seeds a new laying batch. No tool unregisters or removes an empty herd, so an empty herd row can linger and `buy_livestock` would merge into it (same species) rather than create a new one - the second cycle then depends on restocking the existing herd, which brings CHK-04.
- **Second cycle (broilers):** `process_livestock` removes head; if the herd empties the row is removed (`animal-care.ts#removeHead`), so a later purchase creates a new herd.
- **Terminal state:** a 365-day attempt ends at the horizon or at a bankruptcy reason; the score is ledger-derived NAV with the standard terminal-basis rule. No run was executed to observe it.
- **Invariants at the next tick / year boundary:** the poultry and predation invariants are wired into the per-commit hub, and date math uses absolute ordinals, so a year boundary does not by itself invalidate a batch. This is a source argument, not an observed run.

## Economic verdict

- **Technical support:** yes - the loop is exposed, reachable, executed and repeatable from source.
- **Economic viability for the chicken farmer:** **not established.** No fixed-seed poultry-only run exists, no runtime probe was authorized, and the source arithmetic above is an assumption-laden ceiling. It also suggests a strong asymmetry: *not* registering the layer program, and using the on-farm process outlet, dominate the advertised paths - which is exactly what a benchmark should not reward.

## Findings touching this stage

- **CHK-05 (High)** - no fixed-seed poultry-only margin; economic result unverified.
- **CHK-01 (High)** - registered layer program dominated.
- **CHK-02 (High)** - forced molt cannot pay back.
- **CHK-03 (High)** - processing outlet over-values meat relative to the processor outlet.
