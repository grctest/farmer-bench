# Stage 13 — Profit, invariants and repeatability

**Status: Not verified (runtime).** No fixed-seed dispatcher probe was executed,
so no 365-day run is claimed. This stage records the source-verified ledger
structure and the exact source-derived arithmetic that a probe would have to
reconcile. Economic viability is **not established**.

## Source-verified cost and benefit structure (per year)

| Line | Source-verified driver |
|---|---|
| Acquisition | new 2,400,000¢ + kit 60,000¢; used 1,260,000¢ + kit 60,000¢; lease 54,000¢/mo (+5,000/mo kit) × 12 = 708,000¢ |
| 7-day lead | new/lease only; used immediate |
| Lime | 3,500¢/t catalog base; consumed at completion (`tonsPerAcre × acres`) |
| Diesel | 120¢/L base + 15¢/L delivery; 2% at 500 L, 5% at 1,000 L; spreader draws from the tractor, `machineFuelBurnL` |
| Attach/travel | 0.5 h + 4 km per switch at 8 kph |
| Service | 100 h / 500 km; price = condition-gain dealer quote floored at NAV uplift |
| Repair | 0/5/2 part delay days, 2–4 day downtime, express ×1.5, yard half cash + 4 crew-h + skill ≥0.5 |
| Lay-up | 8,500¢ once per year, protects cold exposure |
| Resale | `realisticResaleValueCents` (condition × hours/age × 0.25 haircut); sale nets 3% + 15,000¢; auction ±10% noise capped at NAV×1.1; failed reserve 7,500¢ once |

## Source-derived arithmetic (illustrative only)

- New spreader bought in year 0 and sold at the end of the same year with no
  work: 2,400,000¢ → 1,800,000¢ appraisal (25% haircut) → 1,731,000¢ net of 3%
  commission and 15,000¢ transport → **−669,000¢** before the 60,000¢ kit.
- Used spreader (58 condition, 2,000 h): 1,260,000¢ purchase → 626,400¢
  appraisal (0.58 condition × 0.6 hours/wear ~ age) → 592,608¢ net of 3% and
  15,000¢ transport → **−667,392¢** before the kit.
- Lease: 59,000¢/month with kit × 12 = 708,000¢, no residual, no buyout.
- A single lime pass at 1.5 t/ac on 80 ac = 120 t = 420,000¢ lime at catalog
  base, plus tractor diesel (at 6 kph × 12.2 m × 0.8 ≈ 5.9 ac/h → ~13.6 h; fuel
  burn depends on the tractor's rate) and spreader wear (hours × 0.5 × 0.1).
  These figures are arithmetic on constants only — not a claim about a real
  365-day run's profitability.

## Invariants and repeatability

- `assertStateInvariants` runs after every invoke in the dispatcher. The shared
  ledger postings keep cash/assets/liabilities balanced; `postLedgerEntry` is
  the single posting authority; `hasLedgerOnceKey`/`postOnceKeyedLedgerEntry`
  guard retries.
- `withRecomputedResale` is the single condition/resale writer, so condition
  changes (wear, repair, cold, shop) cannot leave a stale resale behind.
- Purchase/lease idempotency (same-day key), once-keyed maintenance and repairs,
  and deterministic seeded breakdown/auction draws make a second season
  reproducible: condition, engine hours, service clock, lime staleness (year
  index + day) and pH are all persisted on state, so they survive the year
  boundary.
- Repeatability of the lime effect: `field.soil.ph` and `field.lime` persist;
  `limeStaleStatus` computes from persisted `appliedYearIndex/appliedDay` and the
  latest soil test; a second-season application starts from the persisted pH.

## Why the verdict is not "Fully functional"

1. The 400 kg hopper is not a cap and has no refill cycle (F02).
2. Worn-spreader rate loss is caller-claimed, not derived from condition (F01);
   spreader condition does not slow a lime pass (F05).
3. Stale-lime and pH-sufficiency are not booking gates (F03); an in-band
   application can nudge pH toward 6.8 (F06).
4. Unconfigured spreader binding via `attachmentId` is dropped by the lime
   activation path (F04).

## Probe that would close the runtime gap

Command: a minimal fixed-seed public-dispatcher run was **not executed** (no
operator authorization). Recommended single probe: build a fixture state with one
acidic field (pH 5.6), one 80 hp tractor, one `lime_capable_spreader` (new, kit),
10 t lime in inventory; `apply_lime` → `end_phase` × 4 → assert pH rose, one
`fertilizer` ledger line, inventory debited, `field.lime.status` set; then
`lay_up_machine`, winter, `unlay_machine`, `sell_machine`; assert NAV/asset
count and invariants. A second probe should assert the 400 kg cap/refill
behaviour once F02 is fixed.
