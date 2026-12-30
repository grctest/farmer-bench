# Consequence audit — corn (`corn`)

Scope: field corn (`corn`) and its direct comparison/variant identity `corn_early`,
the field/stand/lot/ledger chain that follows a missed, late, unharvested or
mistimed corn crop. Shared machines, crew, bins, buyers, weather and rotation
successor fields are treated as coupling paths, not separate enterprise audits.
`corn_early` is compared as a separate id with bounded aliases and is never
collapsed into `corn` where identity matters (catalog, harvest window, GDD,
price/yield ceiling, insurance APH).

This is a fresh source-first re-audit against the current tree (2026-12-29).
Source is unchanged since the prior 2026-12-28 audit in this folder (git HEAD
`412ab859d`); all seven prior findings (F1–F7) were re-verified and remain open.
Prior reports elsewhere in the repository were read only as **historical** leads
and are not used as current truth.

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` (repeats `2`, `3` are required by the contract and are **not executed** here) |
| Opening scenario | canonical `standard` opening via `buildStartingState`: field `F-001`, 40 acres, loam (OM 4.2%, N 95 kg/ha, P 38 kg/ha, K 200 kg/ha, pH 6.5), two opening zones, 1,000 bu hopper bin, cash `10,000,000¢`, operating line `5,000,000¢`, empty work-order queue, no opening seed/fertiliser inventory |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days for default claims; 730 days for year-boundary and next-season claims; `realism_v1` where microclimate/zone seams matter |
| Runtime probing | **Not re-probed.** No dispatcher probe, test, lint, typecheck, `lat check`, full check chain or live provider was run. No operator authorization was exercised. There is **no** `runtime-probed` claim in this folder. |
| Evidence classes | `source-verified` (code + caller chain), `committed-artifact` (shipped JSON/catalog), `historical` (prior reports/plans, leads only). No `runtime-probed` evidence. |

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** The main corn consequences are
  live and wired end to end: planting window/timing penalties, soil-temperature
  and frost gates, stage-scoped frost/drown/hail/drought/heat kill gates, water
  (stage-weighted Ky) and nitrogen stress, weed/pathogen/continuous-corn
  pressure, standing-shatter accrual after maturity, harvest moisture/shatter and
  grade/moisture dockage, wet-bin shrink/heating/mycotoxin risk with grade
  degradation, aeration/drying/baiting recovery, and a single persisted lot
  quality read by every outlet into the ledger/NAV. However, three live
  consequence paths are incomplete for corn:
  1. unharvested corn has **no published carryover marker**, so a corn stand left
     standing at rollover writes no field-history row, no rollover alert and no
     next-season fitness penalty;
  2. the **default zoned planting path** (zones are enabled in the single realism
     mode and the standard opening carries two zones) uses the legacy planting
     slope instead of the calibrated course and never applies the final-planting
     coverage void factor;
  3. NAV/forced-liquidation marks a mature unharvested corn stand from
     `biologicalYieldPerAcre` and ignores the persisted `stand.shatterPct`, so an
     unharvested stand can remain a full-value "cash crop" on the scoreboard.
- **Economic result: not re-probed (not verifiable in this pass).**
  Source-derived arithmetic only: at the catalog 220 bu/ac ceiling × 460¢/bu and
  a 40-acre field, gross potential is `40 × 220 × 460 = 4,048,000¢` (minus the
  catalog `typical_final_stand_fraction` 0.955 and the 20% provisional harvest
  cost); late-June planting and a frost kill can remove most of it, while the
  unharvested-stand NAV gap can leave it book-valued. None of these numbers is a
  runtime-probed score.

## Per-crop coverage matrix

| Crop / current id | Identity and catalog flags (source-verified) | Neglect/failure focus | Coupling and comparison |
|---|---|---|---|
| Field corn `corn` | `catalog/data/crops/corn.json`; GDD base 10 / upper 30 / 1,425 °C-days, no vernalization; plant Apr 15–Jun 5 (opt Apr 25–May 20); harvest Sep 20–Nov 10; 220 bu/ac ceiling; 460¢/bu; 33,500 seeds/ac; final-stand fraction 0.955; flags `row_crop`, `stubble_crop`, `storage_sensitive`; water peak `tasseling (R1)`; N reference 148 lb/ac | late/out-of-window planting → frost/drought/heat at V6–VT/R1; never harvest past Nov 10; wet bin with no aeration; N/water/insect/disease neglect; repeated wet tillage + seedbank; continuous corn | `corn_early` aliases; preceding soybean/alfalfa/cover-mix legume N credit; next-year rotation pathogen and continuous-corn penalties; shared bin air; shared machinery/crew |
| Early hybrid `corn_early` | distinct `CROP_IDS` id; GDD 1,250; 195 bu/ac; harvest Sep 5–Oct 15; plant Apr 10–May 25 (opt Apr 15–May 5); flags same; aliases only for handling profile (`grainHandlingCropIdFor`), seed bushel weight, water stress, market key, contract profile, storage sensitivity, rotation host group and continuous-corn count | frost escape and the 55% disease-rating ceiling vs full-season corn; earlier maturity/harvest | cannot be treated as `corn` for catalog window, GDD, APH or yield ceiling |
| Soybean `soybean` | legume; 40 lb/ac N credit; `nitrogen_credit_lb_ac` present; host separate (`soybean`) | rotation partner; residue/N credit must not be misread as corn's own fertility | `rotationPathogenPressure`, `legumePredecessorQualityCredit`, continuous-corn break |

Verdict dimensions for the three ids (details in the gate files):

| Entity | Immediate damage | Delayed degradation | Propagation | Persistence | Observation | Paid recovery | Valuation / refusal | Settlement |
|---|---|---|---|---|---|---|---|---|
| `corn` | Pass | Pass | Partial | **Gap for unharvested carryover** | Partial | Pass | **Partial: shatter ignored by NAV** | Pass |
| `corn_early` | Pass | Pass | Partial | same as `corn` | Partial | Pass | same as `corn` | Pass |
| `soybean` | Pass | Pass | Partial | Pass (harvest history) | Pass | Pass | Pass | Pass |

## Coverage caveats

- Every runtime claim in this folder is **source-derived**; no fixed-seed
  dispatcher run was authorized or executed. Seed `2`/`3` repeats and `realism_v1`
  microclimate probes were not executed.
- The opening state was read from source; its numeric NAV was not computed in a
  probe. Opening cash, inventory, acreage and soil come from `scenario.ts`.
- Some published magnitudes are provisional (`confidence: low`/`estimate` in the
  catalog and `timing-curves.ts`), including corn GDD, calendar, seeding and many
  timing curves. They are labelled estimates, not asserted truth.
- `corn_early` is verified alongside `corn` only for alias identity and shared
  consequences; it is not a second full prompt.
- Identity fields are kept separate throughout this report: the field is
  `F-001`; `field.cropStand.cropId` is the planted crop id; a harvested
  `inventory.productId` is the lot crop id. `corn_early` aliases to `corn` only
  for grain-handling profile, seed bushel weight, market key, water-stress
  group, contract/APH profile, rotation host group, storage sensitivity and
  continuous-corn counting; catalog window, GDD, yield ceiling and APH remain
  its own. A lot split preserves the lot `productId`; no alias is read as a
  licence to relabel.
- The audit closed all ten gates at source level; gate outcomes are recorded
  individually because "implemented" and "complete" are not the same.
- Severity: **Critical** = live harness fault, minted money or corrupt state;
  **High** = a required consequence is bypassable or silently missing on a live
  path; **Medium** = consequence exists but is miscalibrated/partially
  observable; **Low** = disclosure/schema quality.

## Report contents

- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md)
- [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md)
- [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md)
- [gate-04-propagating.md](gate-04-propagating.md)
- [gate-05-persistent.md](gate-05-persistent.md)
- [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md)
- [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md)
- [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md)
- [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md)
- [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Read the required non-test `lat.md/` documentation, `README.md` and
  `CHANGELOG.md`; treated `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as
  the implementation map. Status was never taken from `plans/`, `deferred/`,
  prior `prompt_results/` or old prompt prose.
- Resolved each prompt anchor in current `src/` and followed the live caller
  chain from public tool/action → handler → engine mutation → scheduler/Night
  → persisted state → observation → sale/outlet → ledger/NAV → invariants.
- Computed source-derived timing/valuation arithmetic explicitly; this proves
  impossibility/valuation gaps but is not a dispatcher probe.
- Did not modify `src/`, tests, catalogs, config, `lat.md/`, or any other prompt
  folder.
