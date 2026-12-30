# Consequence audit — dry bean

Static, source-first audit of the `dry_bean` consequence chain for
`prompts/consequences/crops/10-dry-bean.md`, re-derived from the current
checkout on 2026-12-29. No runtime probe was executed (see
[verification.md](verification.md)); operator authorization for a fixed-seed
dispatcher probe was not supplied. Prior `prompt_results/` content is
**historical** only and is not used as current proof.

## Scope

Crop id `dry_bean` and its direct coupling paths: planting window and stand,
Sclerotinia host-group rotation with `sunflower`, harvest/shatter, moisture gate
and drying ceiling, bin heating / wet-holding / shrink, buyer outlet gates
(`spot_elevator`, `coop_contract`, `food_hub`, `direct_csa`), ledgers and NAV.
Dynamic field ids, lot ids and work-order ids come from persisted state; none
are invented here.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` |
| Ruleset | `standard` |
| Observability / detail | `full` / livestock detail `herd` |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days (730 days for rotation/pathogen and year-boundary claims; `realism_v1` for zone/weather seams) |

Seeds `2` and `3`, the 730-day and `realism_v1` runs are **source-derived only**
in this pass; no fixed-seed dispatcher was run, so no seed-specific outcome is
claimed.

## Evidence classes

| Class | Meaning in this report |
|---|---|
| **source-verified** | Read directly in current `src/` (and catalog JSON) with a live caller chain. |
| **committed-artifact** | Published in a committed catalog/doc artifact (`dry_bean.json`, `grain-handling.json`, `markets.json`, `lat.md`) and consumed by source. |
| **runtime-probed** | A fixed-seed public-dispatcher probe was executed. **None in this pass** — explicit operator authorization was not supplied. |
| **historical** | Prior audit/prompt text only; not treated as current proof. |

Every material claim below is **source-verified** (catalog values
committed-artifact) unless marked otherwise. Source-derived arithmetic can
prove a unit, window or reachability gap; it cannot prove a dispatcher path
succeeds at runtime.

## Overall verdict

**Partially functional** (technical support), with the economic result
**source-derived only** (no runtime verification).

- **Technical support: Partially functional.** Many seams are live with real
  callers: catalog identity and `storage_sensitive` flag, GDD stand, planting
  window/slope pricing, shared Sclerotinia host group and `sclerotiniaTimingGrade`,
  `dryBeanPodShatterLb`, the 22% severe-moisture gate, the 35 °C drying ceiling
  and `cropHeatDamageShare` + `clampDryBeanHeatRecovery`, the Night
  wet-holding/silo-heating shrink and `binMixingSpoilageShare`, per-outlet
  refusal through `cropQualityRefusal` → `settledLotPriceCents`, and year-boundary
  unharvested carry-over.
- The gaps are concentrated in **reachability** and **state-honesty** seams:
  - **F1 (Critical)** — a harvested `dry_bean` lot carries `unit = 'lb'`
    (catalog `yield_ceiling.unit = lb/ac` → `stand.yieldUnit`), but the storage
    and dryer gates require `unit = 'bu'` or an *oilseed* lb bridge
    (`isOilseedWeightLot`), and dry bean is `handling_class: grain`. So
    `store_grain` → `NON_GRAIN_STORAGE_PROFILE`, `manage_storage move` →
    `VALIDATION_ERROR`, `manage_storage dry_batch` → `NON_GRAIN_LOT`. The whole
    prompt "Bin/dryer" row — 35 °C ceiling, `cropHeatDamageShare`, the
    `safeStorageMoisture` gate, `binMixingSpoilageShare` in a shared bin — is
    **unreachable** for a dry-bean lot through public tools.
  - **F2 (High)** — split / foreign-material dock and refusal have readers but
    no writer (no `splitsPct` / `foreignMaterialPct` ever persisted on a lot).
  - **F3 (High)** — `harvestWindowBlock` closes on the same run day as
    `DRY_BEAN_SHATTER_DEADLINE_DAY` (day 234 = Oct 20), so a direct harvest
    after Oct 20 is refused before the shatter curve can settle at harvest.
  - **F4 (High)** — the shared Sclerotinia host group does not feed the
    in-season `infectionPressure` inoculum, and no harvest caller passes
    `sclerotiniaPressure` to the quality overlay.
  - **F5 (Medium)** — `dry_bean` has no `REPLANT_TRIGGERS`,
    `CALIBRATED_PLANTING_WINDOWS` or `FLOWERING_HEAT_RULES` entry.
  - **F6 (Medium)** — no pre-damage alert for drying air above the 35 °C bean
    ceiling.
  - **F7 (Low)** — the `WET_HOLDING_LIMIT` notice carries no `enablingTool`.
  - **F8 (Low)** — `dryBeanPodShatterLb` ignores its `acres` argument.
- **Economic result: source-derived only.** The catalog sets a 2,000 lb/ac
  ceiling at 35 ¢/lb; settlement is priced per lb through
  `settledLotPriceCents` with a per-lb dock (`dryBeanDockCentsPerLb`, max 16
  ¢/lb) and the `GRADE_DISCOUNTS` ladder (`sample` 0.15, `heat_damaged` 0.30,
  `high moisture` 0.12). No realised NAV, loss or settlement value was
  re-probed, and because of F1 the `heat_damaged` branch has no reachable
  writer for dry bean.

## Gate summary

| Gate | Verdict | Headline evidence |
|---|---|---|
| 1 Triggerable and reachable | Partially functional | Plant/harvest/sale paths reach the omissions; splits/FM (F2) and post-deadline harvest (F3) are unreachable; no replant trigger (F5); **bin/dryer is unreachable because the lot unit is lb (F1)**. |
| 2 Immediate and stateful | Fully functional | Stand, moisture, grade, wet clock, heating, unharvested marker all persisted (for the reachable triggers). |
| 3 Progressive and bounded | Partially functional | Shatter 12 lb/day ≤ 400; heat share ≤ 1; wet-holding hours; silo-heating 0.2%/night; mixing share ≤ 0.25 — but heat share and bin mixing have no reachable caller for a lb lot (F1). |
| 4 Propagating | Partially functional | Sclerotinia host group reaches rotation quality, not in-season `infectionPressure` (F4); bin mixing needs a stored bin (F1); refusals propagate via outlets. |
| 5 Persistent | Fully functional | Day-365 unharvested marker, rotation pressure, hot-bin state, sample-grade lots, receivables survive. |
| 6 Observable and actionable | Partially functional | Head-rot, protectant window, bean-shatter, silo-heating and aeration alerts exist; no dryer over-temp alert (F6); `WET_HOLDING_LIMIT` notice lacks an enabling tool (F7). |
| 7 Recoverable at real cost | Partially functional | Spray, failed-stand replant, disposal, aeration (conditional) reachable; re-dry via `dry_batch` is not reachable for a lb lot (F1); splits/FM uncleamable (F2). |
| 8 Valued and refused correctly | Partially functional | All outlets consume `settledLotPriceCents` + `cropQualityRefusal`; severe moisture and sample grade price everywhere; splits/FM path dead (F2); `heat_damaged` unreachable (F1). |
| 9 Settled and durable | Fully functional | Single-writer harvest ledger, drying batch once-keys, co-storage stamp, NAV and invariants. |
| 10 Repeatable and economical | Partially functional | Rotation persists across crops; no replant trigger (F5); no harness fault found in source. |

## Per-entity coverage matrix

Rows require an explicit decision for immediate damage, delayed degradation,
propagation, persistence, observation, paid recovery, valuation/refusal and
settlement.

| Entity / current id | Immediate damage | Delayed degradation | Propagation | Persistence | Observation | Paid recovery | Valuation / refusal | Settlement |
|---|---|---|---|---|---|---|---|---|
| Dry-bean stand `dry_bean` | Stand/GDD at plant; `cropWeatherStress` crust loss; `evaluateCropKillGates` frost kill at 2 °C | `dryBeanPodShatterLb` past day 234; `cumulativeQuality` product; flowering→pod-set drought Ky 1.15 | Sclerotinia grade via `sclerotiniaHarvestSettlement`; rotation row to next host | `cropStand`, `fieldHistory`, day-365 `unharvested_dry_bean` marker | head-rot, protectant window, bean-shatter alert, `get_field_status` | replant failed stand, `terminate_crop` | harvest grade, 0.8× contract fallback factor | harvest lot value, ledger once |
| Sunflower predecessor `sunflower` | Rotation host-group `sclerotinia` in `fieldHistory` | `rotationPathogenPressure` (interval 3) → `refinedRotationQualityFactor` ×(1−0.08p) | Host group shared (`ROTATION_PATHOGEN_HOST_GROUPS`) → interval inoculum; NOT in-season infection pressure (F4) | `fieldHistory` row survives rollover | `get_field_status` rotation read | rotate 3 years, spray protectant | `US No. 2`/`sample` via `sclerotiniaTimingGrade` when pressure reaches it | same settlement path |
| Buyer outlets `spot_elevator`, `coop_contract`, `food_hub`, `direct_csa` | `ELEVATOR_REJECTED` at >22% severe gate | `dryBeanDockCentsPerLb` moisture/splits/FM dock | same truth via `settledLotPriceCents` in every channel | refusal recorded at call time (payable 0) | `settledLotPriceCents` quotes | dry then resell; disposal | refusals & docks everywhere; splits/FM unreachable (F2) | ticket / cash once |
| Bin/dryer (dynamic lot id) | **Not reachable for a lb dry-bean lot (F1)**: `store_grain` → `NON_GRAIN_STORAGE_PROFILE`, `dry_batch` → `NON_GRAIN_LOT` | Night open-air exposure shrink on an unstored lot; wet-holding shrink *if* a zoned harvest stamped the clock | `binMixingSpoilageShare` needs a shared stored bin — blocked (F1) | wet hours, `heatDamageShare`, `coStoredMateRiskIndexes`, `SILO_HEATING` notice (if stamped) | silo-heating notice, aeration `get_storage_status` | `dry_batch`/`aerate` blocked or conditional | `heat_damaged` grade unreachable (F1) | drying fee+fuel unreachable; shrink ledger |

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

## Coverage caveats

- Core source (`src/farmbench/`) was the authority; `src/_elysia/` mirrors were
  not treated as the production path.
- The `realism_v1` zone columns (zoned harvest, per-zone infection pressure)
  were checked by reading, not by a run.
- Where a consequence is blocked by F1, the failing gate is recorded as a
  reachability failure, not as an unimplemented helper.
