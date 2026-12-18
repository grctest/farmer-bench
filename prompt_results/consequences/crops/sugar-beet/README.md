# Consequence audit — sugar beet (`sugar_beet`)

Scope: the `sugar_beet` stand, its crop-scoped machine `beet_defoliator_lifter`, the cooperative
buyer `coop_contract`, dynamic clamp lots, and the following field's plow/rotation state. Source-first:
current catalog and engine code were read before any `prompt_results/` text, and prior reports are used
only as historical leads (see `findings-and-fixes.md`).

## Run identity

| Item | Value |
|---|---|
| Seed / ruleset | `1` / `standard` |
| Observability / livestock detail | `full` / `herd` |
| Opening scenario / perturbation | canonical `standard` opening / `baseline` |
| Difficulty / stance | `standard` / `pragmatist` |
| Horizon | 365 days; 730 for rotation and year-boundary claims |
| Realism variant | `realism_v1` for zone/frost seams |
| Runtime probing | **Not re-probed.** No tests, lint, typecheck, `lat check`, full checks, live provider or dispatcher probe was run. No operator authorization for a probe was present. |

Evidence classes used below: **source-verified** (read in current `src/farmbench/**`),
**committed-artifact** (catalog JSON, `lat.md`, README/CHANGELOG), **runtime-probed** (none in this
audit) and **historical** (prior `prompt_results/` text). Every number that would only be an outcome
of a run is labelled as a source-derived estimate, never a realized result.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** The stand, harvest lot, sugar/tare bands, value
  factor, clamp decay, paid clamp protection, rotation pressure, plow obligation, spot sale and
  forward-contract settlement all exist as live code paths. But several required consequences are
  missing or mis-wired: no sugar-beet unharvested carry-over marker; frost injury to clamped roots
  fires only while a seeded `frost` event is active; sugar/tare clamp decay compounds quadratically;
  there is no defoliation work order at all; `deliver_to_coop` is bushel-only so root lots can never
  use it; and root lots enter the bushel haul/elevator path through `sell_spot` even though
  `haul_load` refuses them.
- **Economic result: Partially functional.** Sugar beet has a real catalog price (4,800 ¢/t), a
  measured quality factor, a 0.8× no-contract fallback and a forward-contract path. But a value
  factor above 1 cannot raise cash (the `stateDerivedValueFactor` branch has no production writer),
  the co-op premium/patronage path is unreachable for root lots, freight and forward-shortfall
  penalties are priced as if tonnes were bushels, and the proper harvest kit (200 hp lifter plus a
  ≥200 hp tractor) costs far more than one season of a 40-acre beet crop. These are catalog/engine
  arithmetic, not observed run outcomes.

## Per-entity decisions (Section 2 matrix)

| Entity | Immediate damage | Delayed degradation | Propagation | Persistence | Observation | Paid recovery | Valuation/refusal | Settlement |
|---|---|---|---|---|---|---|---|---|
| `sugar_beet` stand | Stand persisted at planting with priced fitness (window, final date, frost override, seed quality) | GDD shortfall and frost kill before maturity; sugar/tare decay post-harvest | Rotation pressure to next beet crop | Stand survives rollover and blocks replanting | `get_field_status` sugar-beet note, stage/GDD, deadlines | Replant only on failed stand, or till the plow | Coop contract vs 0.8 fallback at harvest | Harvest summary and lot value |
| `beet_defoliator_lifter` | Wrong implement refused at activation unless mismatch acknowledged | 6% lifter breakage and 18% header-mismatch loss persist on the lot | Shared machine capacity | Stamp on lot/harvest report | Machine-scope verdict | Re-lift is not modelled; the stand is consumed | Value/quantity into the lot | Single lot mint |
| `coop_contract` | Contract factor 1 vs 0.8 at harvest | Grade haircut at forward settlement | Buyer standing | Contract record persists | `CONTRACT_FALLBACK_APPLIED`, plow/clamp alerts | `sign_marketing_contract` | Grade only at forward settlement; no hard refusal for beet | Night `settleDueForwardContracts` |
| Clamp (dynamic lot) | `storageQuality` and lot value written at Night | Sugar/tare decay, rot multipliers, frost nights | Bin-mixing does **not** run for root lots | Lot and quality survive rollover | Clamp days, sugar/tare, `CLAMP_HOLD_EXCEEDED` | `manage_storage action=protect_clamp` (1,200 ¢) | Value factor at spot; grade at contract | Lot value into NAV; no ledger write-down |
| Following field | Stand blocks planting | Three-year rotation penalty | Pathogen memory through field history | Field history capped at 4 seasons | Plow alert, rotation warnings | Till pass clears plow flag | Yield fitness at next planting | Ledger for till fuel/wear |

## Coverage caveats

- No dispatcher success is asserted. Reachability claims are source-derived from the registered tool,
  its availability predicate and the handler gate.
- Market prices are catalog/profile inputs (`sugar_beet` profile base 600 with default `bu` unit,
  catalog base 4,800 ¢/t), not observed prices.
- `lat.md/web-client.md` and `lat.md/operator-dashboard.md` were not read in full: they describe the
  dashboard projection, not engine settlement. All settlement-relevant `lat.md` documents named by
  the prompt were read (`crops`, `crop-operations`, `tool-catalog`, `tool-plumbing`, `tools`,
  `tool-domains`, `scheduler`, `scoring`, `land-water`), plus root `README.md` and `CHANGELOG.md`.
- The 730-day rotation/year-boundary claims are derived from rollover source (`advancePhase` changes
  only the clock) and field-history retention; no 730-day run was executed.
- Zone/frost `realism_v1` seams were read in source (`crop-zones.ts`, `grid-tick.ts`) but not run.
