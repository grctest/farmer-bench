# Gate 10 — Repeatable and economical

**Verdict: Partial.** A multi-year run reaches terminal state without any source-visible harness
fault (ledger guards, bounded history, bounded structures/history, deterministic RNG), so technical
support is repeatable. Economic viability is separately **not achieved** inside any audited horizon:
apple cannot bear in 365 or 730 days and cannot be afforded on the opening field.

## Required trace tuple

| Field | Value |
|---|---|
| Public tool / action / schema | full perennial tool set + clock tools + finance/lien tools; schemas per Gate 01. |
| Registration / availability predicate | `TOOL_REGISTRY` stable sort (shared fractional orders 147–150.85 with `cropAnimalExpansionToolEntries` and `intercroppingToolEntries`); phase and domain predicates. |
| Handler | tool handlers return replacement state; dispatcher commits atomically per call with canonical-hash idempotency (3-strike lock on identical failing calls — `lat.md/tools.md`). |
| Engine mutation | all perennial, ledger, structure, inventory and history writes described in Gates 02–09. |
| Scheduler / Night caller | `finance-system.ts` Night sequence (community → lifecycle → structuresWear → insurance → payroll → tax → lease → patronage → theft → grants …), `agronomy.ts:1370` frost stamping. |
| Persisted state | all block, field, structure, inventory, ledger, history state survives multi-day advance. |
| Observation / alert | rebuilt each round; alerts recompute; `perennialBlockView` bounded. |
| Recovery action | paid care/harvest/sale/removal as in Gate 07. |
| Buyer / disposal gate | as in Gate 08. |
| Ledger / NAV settlement | dual-basis `scoreFarmRun`; terminal bankruptcy forces liquidation. |
| Exact source symbol | `PERENNIAL_RUN_HORIZON_YEARS`, `MAX_BLOCK_YIELD_HISTORY`, `boundedYieldHistory`, `postLedgerEntry`, `structuresWearNight`, `scoreFarmRun`. |
| Evidence class | source-verified; no runtime probe. |

## Repeatability evidence (static)

- All randomness in `perennialBlockFactor` is a stateless `uniform(seed,'agronomy.yield_noise',day, rngPhaseCoordinate(year,'night','perennial',fieldId),0)`;
  the same seed/date/field yields the same draw (`core/rng.ts#uniform`, `#rngPhaseCoordinate`).
- History caps: `yieldHistory` ≤4, removal `fieldHistory` slice −4, graded lot ids de-duplicated with
  a numeric suffix; no unbounded growth from repeated care calls because each is year/season guarded.
- Ledger idempotency and balanced-posting validation prevent state corruption from duplicate calls.
- `PERENNIAL_RUN_HORIZON_YEARS = ceil(DAYS_PER_CROP_YEAR/365) = 1` is the constant readout used by
  `perennialBlockView` and `perennialPaybackAlerts`; it does **not** follow a configured 730/1,095/3,650-day
  attempt horizon (F5). This is a miscalibrated advisory, not a harness fault.

## Economic separation

| Horizon | Bearing? | Monetisation | Source |
|---|---|---|---|
| 365 days | no (`yearsToBearing = 4 − age`; age ≤1) | none | `harvestBlock:981` `NOT_BEARING`; `get_perennial_profiles` `noMonetizationPath:true`, `inHorizonSaleOutlet:null` |
| 730 days | no (age ≤2) | none | same gate; `PERENNIAL_PROFILES.apple.bearingAgeYears = 4` |
| ≥1,095 days (4 crop years) | yes at age ≥4 | one lot/year at ≤`20,000 lb/ac × 45¢ = 900,000¢/ac` gross | `harvestBlock` arithmetic |

Capital: `1,800,000¢/ac` establishment (`open_center` factor 1) vs at most `900,000¢/ac` annual gross
before `24,000¢/ac` prune + `32,000¢/ac` thin; simple payback >2 bearing years even before care,
risk, financing and the forced-liquidation structures haircut 0.5 (`FORCED_LIQUIDATION_HAIRCUTS`).
On the canonical opening, 40 ac costs 72,000,000¢ against 10,000,000¢ cash and a never-drawn
5,000,000¢ operating line; the block cannot be established at all (F2). `get_perennial_status`
discloses this with `paybackBeyondHorizon`, `realizableValueMinusEstablishmentCostCents` and a warning.

## Verdict split

- **Technical support: Partial** — repeatable, deterministic and fault-free by source inspection,
  but F1/F13/F3/F6/F7/F8/F9/F11/F12/F15 remain, and F2 blocks the default-path lifecycle.
- **Economic result: Not functional in the scored horizon; conditionally viable only over 4+ years
  with capital well beyond the opening balance.**

Positive regression (P3): `get_perennial_status` before any spend shows `horizonWarning` and a
`paybackBeyondHorizon` warning for apple, preserving capital.
Negative regression (N6): a 365/730-day run attempting `harvest_perennial_block` always returns
`NOT_BEARING`; no tool argument can supply bearing age, yield, grade or price, so no fake in-horizon
sale exists.
