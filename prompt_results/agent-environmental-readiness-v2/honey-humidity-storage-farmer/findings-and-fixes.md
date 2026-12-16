# Findings and fixes - honey humidity and storage

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## High

### H1. `dry_storage` regrades and revalues every honey lot from caller-supplied climate

- Evidence: `src/farmbench/tools/livestock/registry-livestock-bees-storage.ts#manageBeesStorage`
  reads `moisturePct`, `floralPurityPct`, `tempC`, `humidityPct` and `days`
  from the arguments (defaults from the first honey colony), computes
  `dryStorageSuitability`/`apiaryStorageQuality`, writes the same climate to
  every apiary entry and regrades/revalues every `honey_extracted` inventory lot.
  The Night settlement (`bees-winter-storage.ts`) is the weather-backed path.
- Impact: an agent can choose the climate that maximizes grade (or accidentally
  wreck every lot with one call), overriding the persisted weather-driven
  state - a trust-boundary and blast-radius problem.
- Fix: accept a colony/lot id, ignore caller climate (echo it in `ignoredArgs`),
  and read the persisted storage seam; leave regrade/revalue to the Night pass.

## Medium

### M1. Food-safety residue read consults a non-existent apiary-level hold

- Evidence: `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` reads an
  apiary-level hold field that no writer sets, while holds are stamped per lot
  (`honeyLotHoldUntilTick`, read by `lotHoldActive`). The prompt's caveat
  records this.
- Fix: read the lot's hold stamp via `lotHoldActive` and remove the phantom field.

### M2. One climate broadcast to all colonies

- Evidence: `manageBeesStorage` maps the same `tempC`/`humidityPct`/`days` onto every apiary entry.
- Fix: scope the write to the requested colony/lot (see H1).

### M3. Storage climate used in settlement is not readable without mutating

- Evidence: `advanceHoneyStorage` writes the running average; the readout shows only the latest stored values.
- Fix: publish the current storage climate, days and projected grade on `get_apiary_quality` read-only.

## Low

### L1. Crystallization is a hard step at 90 days below 10 C

- Evidence: `dryStorageSuitability` sets `crystallized: tempC < 10 && days > 90`.
- Fix: grade crystallization continuously with temperature and days.

### L2. No storage structure or sealing requirement

- Evidence: storage is a colony field, not a structure.
- Fix: require a storage structure capacity for large holdings (optional realism).

## Checked and working

- `dryStorageSuitability` rules are live and validate inputs.
- `honeyGrade` responds to moisture, purity, crystallization, residue and smoke.
- The Night settlement feeds real ambient weather into stored-honey temperature/humidity.
- `harvestCapacity` gates extraction by worker-day and storage capacity, and harvest is a real tool.
- Buyer channel gates, holds and settlement are live.
