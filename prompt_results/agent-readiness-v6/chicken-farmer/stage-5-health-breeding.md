# Stage 5 — Health and breeding

Question: are disease, treatment, withdrawal, quarantine, standstill, movement
certificates, and recovery reachable and enforced at every sale outlet for a
poultry flock, and does breeding use the hatchery rather than gestation?

## Stage verdict

**Fully functional (source-verified)** for the health/withdrawal seam; the
main friction is that a movement certificate is required after purchase before
any sale (F-06). No runtime probe was run.

## Gate matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes — `manage_livestock` (treat/call_vet/report_disease/standstill_status/movement), `husbandry_task` (vaccinate/deworm), `schedule_health_programme`, `run_herd_diagnostic`, `quarantine_herd` | `MANAGE_LIVESTOCK_ACTIONS` `registry-livestock.ts:3660`; `herd-health.ts:24,54` |
| Reachable | yes — all are `M/A/E` and only need a herd except the two health-programme tools | registry predicates |
| Executed | yes — `treat` posts a withdrawal + `treatments[]`, `report_disease` sets quarantine/standstill, `vaccinate` calls `vaccinateHerd` | `registry-livestock.ts`, `engine/livestock-disease.ts` |
| Effective | yes — `livestockSaleGate` and `lotFoodSafetyBlock` read persisted treatment/quarantine/standstill state at every outlet | `engine/livestock-sale-gate.ts` |
| Observable & recoverable | yes — `standstill_status`, `get_herd_status` withdrawal/quarantine status; refusal carries `enablingTool` | `livestockSaleEnablingTool` (`livestock-sale-gate.ts:127`) |
| Settled & durable | yes — withdrawal ticks count down; recovery clears the block | `withdrawalTicksRemaining` |
| Repeatable | yes | — |

## Traces

### `manage_livestock` `treat` / `call_vet` / `report_disease` / `standstill_status`

| Field | Value |
|---|---|
| `treat` | schema `{action:'treat', herdId, product, doseMlPerHead?, route?, withdrawalTicks?}` — validation clamps caller-supplied withdrawal; writes `herd.treatments[]` with `withdrawalTicksRemaining`; ledger cost; clinical-sick cleared only via treatment; `CLINICAL_SICK` block cleared after a course |
| `call_vet` | paid visit, advice/health improvement |
| `report_disease` | `{pathogen, standstillDays, severity}` → `herd.quarantineUntilDay`/standstill radius, `diseaseControlZones`; poultry-specific HPAI with `POULTRY_HPAI_ANNUAL_RISK = 0.001` behind `poultryHpaiDrawEnabled` (`livestock-disease.ts:34-36`) gives the calibrated control-zone + depopulate response |
| `standstill_status` | read of `arrivalStandstill`, `herdQuarantined`, `quarantineUntilDay`, standstill radius and control-zone membership |
| Source symbols | `manageLivestock` dispatch (`registry-livestock.ts`), `vaccinateHerd`, `checkLivestockSaleAllowed`, `arrivalStandstill` (`livestock-husbandry.ts`) |
| Evidence class | source-verified |

### `husbandry_task` `vaccinate` / `deworm`

| Field | Value |
|---|---|
| Handler | `husbandry_task` task enum (`animal-care.ts:377`); `vaccinate` calls `vaccinateHerd(herd, pathogen ?? 'respiratory', clock)` at `animal-care.ts:645`; cost 5000 c / 1 h (vaccinate), 1500 c / 0.5 h (deworm) from `CARE_TASK_SPECS` |
| Effect | health delta +1, `careTasks` record; crew-hours capacity check at `:495-527` |
| Observation | `herdDetailView` care coverage, `careTasks` |
| Source symbol | `husbandry_task`, `CARE_TASK_SPECS`, `vaccinateHerd` |
| Evidence class | source-verified |

### `schedule_health_programme` / `run_herd_diagnostic`

| Field | Value |
|---|---|
| Tools | `herd-health.ts:24` and `:54` (`M/A/E`) |
| Catalogue | `HEALTH_TASKS` (vaccinate 2500 c / 365 d / skill 0.4, FEC 1200 / 90 d, SCC 800 / 30 d, lameness 900 / 30 d, pregnancy 1800 / 60 d); `MAX_HEALTH_TASKS_PER_HERD = 12`; vet-assistant certification gating; `coveragePct` |
| Species filter | only SCC is dairy-gated (`herd-health-programme.ts:305`); a layer/broiler herd accepts the generic programme (vaccinate, lameness …) |
| Effect | stores `herd.healthProgramme`, tasks become scheduled obligations the herd-work system checks; a missed task downgrades health |
| Observation | `programme_status`-like coverage reported by `get_herd_status`; `herd-work.ts:240` names `run_herd_diagnostic` as enabling tool |
| Source symbol | `scheduleHealthProgramme`, `runHerdDiagnostic` |
| Evidence class | source-verified |

### Species-only actions not on the poultry path

`fec_test`, `drench`, `housing_check`, `programme_status` are not in
`MANAGE_LIVESTOCK_ACTIONS` for the chicken farmer; `fly_control` is in the
enum but is a general action. Nothing in the poultry path depends on them.

### Breeding — the hatchery, not gestation

- Layers and broilers reproduce only through `manage_poultry set_eggs` →
  `advanceHatcheryNight` (21-day incubation, seeded `'hatchery'` RNG) →
  `placeChicks` (`INCUBATION_DAYS=21`, `PULLET_REARING_DAYS=126`,
  `BROILER_GROWOUT_DAYS=63`). No gestation/pregnancy path applies.
- Economically the hatchery is dominated: an egg costs 120 c and hatches ~0.85
  chicks (≈141 c/chick), then 126 days of rearing feed (0.11 kg × 38 c = 4.18
  c/day ≈ 527 c) to point of lay ⇒ ≈ 668 c per layer, vs a bought point-of-lay
  pullet at 350 c. For broilers the 63-day grow-out ends at 3.5 kg (see F-03).

### Sale-gate parity (every outlet)

`livestockSaleGate` (`engine/livestock-sale-gate.ts`, one function used by all
outlets) evaluated in this order: `CLINICAL_SICK` → `WORKING_ANIMAL_NOT_SALEABLE`
→ arrival standstill (`STANDSTILL_BLOCK`) → herd quarantine (`QUARANTINE_BLOCK`)
→ `quarantineUntilDay` → material-vector episode → standstill radius →
control zone → farm `diseaseControlZones` → avian control-zone unknown distance
→ `saleGateForHerd` withdrawal → `DEADSTOCK_NOT_SALEABLE` →
`CERTIFICATE_REQUIRED` → broiler maturity (`IMMATURE_BATCH`) → evasion fine.

| Outlet | Gate applied | Source |
|---|---|---|
| `sell_product` (eggs, spent-hens, meat-chicken lots) | `livestockProductGateBlock` loops the product's lineage herds through `livestockSaleGate`, plus `lotFoodSafetyBlock` (`LOT_QUARANTINED`, `FEED_SAFETY_HOLD`) and `lotSettlementGuard` | `registry-livestock-sales.ts` |
| `send_to_processing` (carcass delivery) | delivery acceptance (`welfare ≥ 50`) and the sale gate via `livestockSaleGate` | `markets.ts:1870+` |
| `process_livestock` | `livestockSaleGate` (maturity for broiler; quarantine/withdrawal/certificate) | `animal-care.ts:1340-1620` |
| live `manage_livestock` `sell` / auction | `cullQuoteForHerd` + `livestockSaleGate`; state-derived cull class, caller premium rejected | `registry-livestock.ts:2770+` |
| `cull_livestock` | `livestockSaleGate` | `animal-care.ts:1000+` |

**F-06 (Medium):** `buyLivestock` appends a purchase movement with no
`certificateId`; `certificateForHerd` returns `null` until a movement
certificate is issued (`CERTIFICATE_REQUIRED`, enabling tool
`manage_livestock action=movement`). So after buying a flock the agent cannot
sell eggs, processing, or live animals until it issues a movement — an
undisclosed extra step (the prompt's setup list does not mention it). It is
recoverable (the refusal names the enabling tool), hence Medium.
