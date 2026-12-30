# Consequence audit — cover mix (`cover_mix`)

Audit prompt: `prompts/consequences/crops/15-cover-mix.md`.
Fresh source-first report derived from the current tree.

Scope: the catalog crop `cover_mix` (rye 70 / crimson clover 16 / oilseed radish
7 lb/ac), the `plant_intercrop` / `terminate_intercrop` / `graze_cover_crop`
seams, the whole-field plant/terminate path, and the direct coupling to the
following cash stand, the `weedSeedbank`, soil N, the 5,000¢/ac soil-service
credit and NAV. This crop is unsellable by design (`base_price: null`,
`yield_ceiling: null`); its consequence is a failed ecological service, a weed
seedbank and a soil legacy that survive the year boundary.

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` (repeats `2` and `3` required; **not executed** — static source audit) |
| Opening scenario | canonical `standard` opening: field `F-001`, 40 acres, loam, two opening management zones, cash `10,000,000¢`, empty work-order queue |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days default; 730 days for weed-seedbank / year-boundary legacy; `realism_v1` for zone/frost seams |
| Runtime probing | **Not re-probed.** No dispatcher probe, test, lint, typecheck, `lat check`, full check chain or live provider was run. No operator authorization was exercised. There is **no** `runtime-probed` claim in this folder. |
| Evidence classes | `source-verified` (code + caller chain), `committed-artifact` (shipped JSON/catalog), `historical` (prior reports/plans, leads only) |

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** The stand model, biomass-from-GDD
  (`coverMixBiomassKgHa`), planting timing/final-planting penalty, whole-field
  `terminate_cover` settlement (N credit, residue, 0.85 seedbank suppression,
  one-time 5,000¢/ac service credit) and the grain-lot/outlet refusals are live
  and wired to real callers. However, the zoned termination path (the default
  opening attaches two zones) skips the service credit, soil N, residue and
  seedbank suppression; the `plant_intercrop` seam ignores the Sep 1–Oct 5
  window and the soil-temp gate and starts at full biomass; the service credit
  is flat and paid even for a failed/zero-biomass stand; grazing depletion is
  erased nightly; cover mix can still be sold as hay via the forage enterprise;
  an unterminated stand has no year-boundary carryover marker; and the live
  seedbank caller drives a standing cover up.
- **Economic result: Partially functional.** Source-derived only: at 40 acres
  the published service credit is `5,000 × 40 = 200,000¢`, the full N credit is
  `38 lb/ac × 1.12085 = 42.6 kg N/ha`, and a healthy cover suppresses the
  seedbank by factor `0.85` on termination. The whole-field path posts these
  once; the zoned path posts none of them; the credit is not scaled by biomass;
  mowing/baling can mint a sellable hay lot at catalog forage prices; and
  grazing can re-mint feed value after nightly biomass reset.

Severity scale: **Critical** core loop broken / settlement impossible; **High**
major published consequence missing or wrong; **Medium** partial gap or inverted
incentive; **Low** observation/edge/terminology.

## Per-entity coverage matrix

| Entity / current id | Immediate damage | Delayed degradation | Propagation | Persistence | Observation | Paid recovery | Valuation / refusal | Settlement |
|---|---|---|---|---|---|---|---|---|
| Cover-mix stand `cover_mix` | late seeding sets `plantingFitness`; low biomass | N credit scales with `biomassFraction`; `seedSet` at GDD fraction ≥ 1 | follower quality via `fieldHistory` | stand survives year boundary (no reset, no marker) | `get_field_status.coverMix` (biomass, stage, seedSet, frostRisk, serviceCreditCents) | `terminate_crop` (machine+operator) | null `base_price` → `UNPRICED_CROP` on harvest, `UNSELLABLE_CROP` on sale | whole-field path posts N + residue + 0.85 seedbank + 5,000¢/ac once; zoned path posts none |
| Intercrop seams `plant_intercrop`, `terminate_intercrop`, `graze_cover_crop` | `plant_intercrop` adds 6,178 kg/ha immediately; no window gate | 30-day min age; 21-day rest; 800 kg/ha graze floor | `intercropFactor` 0.6 competition for 60 days; `intercropAlerts` | `intercrop` seam persists; terminates only by call | `get_intercrop_status` + `intercropAlerts` | `terminate_intercrop` (free), `graze_cover_crop` | no sale of intercrop | `pay()` debits seed/labour cash only; no service credit, no history |
| Following cash stand (dynamic `fieldId`) | `FIELD_OCCUPIED` while cover stands | +2% quality and −0.05 weed pressure only if `cover_mix` is in history | `rotationWeedPressure` / `refinedRotationQualityFactor` read last-4 history | `weedSeedbank` and `fieldHistory` persist | `fieldHistory` in `get_field_status` | must terminate standing cover first | n/a (cash crop) | `soilServiceCreditCents` read from ledger memos |
| Buyer outlets (none valid) | `harvestToInventory` / `harvestZone` throw `UNSELLABLE_CROP` | none | none | none | `coverMix.unsellable: true` | n/a | grain lot, elevator ticket, settlement, contracts refuse | no cash; **exception**: baled hay via `manage_forage` / `sell_forage` (F4) |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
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

## Coverage caveats

- Static source audit; no runtime re-probe. Behavioural statements are
  `source-verified` or `committed-artifact`; `historical` items are used only
  as leads.
- The zoned (`realism_v1`) path is not an edge case: the canonical opening
  attaches two zones to `F-001`, so the default field routes `plant_field` and
  `terminate_crop` through the zoned fan-out (F1).
- A legacy alias `gate-08-valued-and-refused.md` is retained with a redirect to
  the canonical gate file so no stale duplicate text remains.
