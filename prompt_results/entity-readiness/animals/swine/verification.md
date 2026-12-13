# Verification - swine

## Method

Source-first, per the re-run rules:

1. Read every non-test Markdown file directly under `lat.md/` (no `tests/**`, no
   `.cache/**`), plus root `README.md` and `CHANGELOG.md`. The named
   `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`,
   `tool-catalog.md`, `tool-plumbing.md`, `tools.md` and `navigation.md` do not
   exist in this checkout; the current map came from `livestock.md`,
   `livestock-systems.md`, `nutrient-herd-detail.md`, `compliance-trade.md`,
   `weather.md`, `scheduler.md`, `machinery-labor.md`, `marketing-channels.md`,
   `events-markets.md`, `finance.md`, `catalog*.md`, `tool-domains.md`,
   `enterprise-economics.md`, `scoring.md` and `invariants.md`.
2. Resolved each named symbol in `src/farmbench/**`, then followed callers up to
   the registered tool, the dispatcher, the tick and the ledger/invariant.
3. Recorded the persona (seed `7`, `realism_v1`, default opening, 365 days) without
   running it.

## Verified (source-verified)

- Identity: `swine` loads from the catalog, is in `ANIMAL_IDS`, costs 30,000 c/head,
  has 114 d gestation, four feed SKUs, 8 L water, 1.5 kg manure, 180-day purchase age.
- Caps: 100 head enforced on the buy side and used as the tick denominator; 8 sows
  clamped on purchase and rejected by the invariant.
- Facilities: the three swine rows exist with distinct capacities/AU factors and are
  bindable through housing; unknown/full facilities are refused.
- Alias: `swine_finish` normalises to `swine`; one calibrated baseline exists, so no
  distinct nursery/sow baseline is overwritten.
- Ration: four required components, omission penalty, silage substitute, heat,
  water, colostrum, ration-switch acidosis, forbidden/hazard refusal.
- Thermal: temperature, humidity, airflow, density and water availability all reach
  `heatIntakeFactor`; the airflow and water interventions persist.
- Health: ASF/PRRS reportable orders persist a 3-mile radius and 30-day lock that
  decays nightly and blocks sale; treatments/withdrawals gate live sales;
  `quarantine_herd` sets a bounded deadline.
- Breeding: 240 d/BCS 2.5/114 d, 10-piglet litter, 160-day interval check, 0.4
  replacement, 900-day lifespan, 1.5->7->140 kg curve.
- Products: pork 75 c/lb, piglet 5,000 c/head; state-derived carcass grade; head
  removal only for the matching cull product; transport welfare in the auction path.
- Cull: `aged_sow` from persisted state; caller can only downgrade.
- Manure: 1.5 kg/head/day, Night wage, application/storage tools, mass-conservation
  invariants.
- Death: proportional removal, deadstock gate, priced disposal.
- Scoring: livestock in the canonical tick, herd NAV bucket, Night invariant hub,
  year roll.

## Not verified (and why)

- **Runtime behavior: not re-probed.** No dispatcher probe, no live provider, no
  `bun test`, no full check chain (re-run rules). All success claims are source claims.
- **Economic viability:** no fixed-seed swine year was run. The buy-to-finish
  arithmetic (30,000 c purchase vs ~23,149 c market hog) is source-derived and is
  reported as calibration evidence, not as a run outcome.
- **Committed artifacts:** none regenerated; prior reports were not used to
  establish current status.

## Commands deliberately not run

`bun test`, `bun run check`, `farmbench run`, `farmbench smoke`, any dispatcher or
provider probe, `lat check` on the project graph (the audit did not modify `lat.md/`).
