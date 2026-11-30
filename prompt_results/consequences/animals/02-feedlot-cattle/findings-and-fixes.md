# Findings and fixes — feedlot cattle

Severity model: Critical = state corruption/harness crash/money mint/core-loop blocker; High = major missing consequence, exploitable bypass, or material valuation failure; Medium = partial mechanic or hidden state; Low = localized schema/document/helper drift.

## FEED-C-01 — High

**Finding.** No animal-fire consequence exists. `advanceHerdForTick` has no fire consumer for cattle, feed, pen, or structure, and no paid fire-repair action exists in the livestock or registry tool trees. Heat load and thermal mitigation are modelled, but a barn/feed fire has no state, cost, or liability path. Source-verified absence (prompt requires explicit record).

**Symbols.** `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`

**Fix.** Add persisted `herd.fireDamage` consumed by `advanceHerdForTick` plus a bounded paid `manage_livestock` repair action posting via `postLedgerEntry` with residual grade damage.

**Positive regression.** Trigger bounded fire and pay repair: assert cattle/feed/structure loss, posted cost, discounted grade until recovery.

**Negative regression.** Pass caller `fireDamage=0` after a real fire and sell: assert persisted damage still discounts; pen with no event shows no charge.

## FEED-C-02 — Medium

**Finding.** `advanceDisposalCompounding` is gated to `realism_v1` or explicit `enableDisposalCompounding`, so under default `standard` the nightly compounding fine, outbreak pathogen, and cap have no caller; only flat `chooseDisposalMethod` charges. Source-verified hidden-state limitation (opt-in by design).

**Symbols.** `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding; src/farmbench/engine/run-config.ts#enableDisposalCompounding`

**Fix.** Enable compounding under `standard` behind the cap with a single-writer guard on death movement ids, or disclose the disabled state in `get_herd_status`.

**Positive regression.** With opt-in on, leave a steer past deadline: assert one capped fine and disposal stops further charges.

**Negative regression.** Under `standard`, assert repeated Night calls post no fine and no duplicate liability on replay.

## FEED-C-03 — Medium

**Finding.** Pen-wide BRD propagation under default `herd` detail is an aggregate hazard multiplier in `advanceHerdDisease`; `advanceAnimalsSeir` runs only from `advanceHerdDetail` for cohort/individual detail via `resolveLivestockDetail`. One sick steer is not an individually tracked source for pen-mates in a default run. Source-verified partial mechanic.

**Symbols.** `src/farmbench/engine/livestock-cohorts.ts#advanceAnimalsSeir; src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`

**Fix.** Add a persisted aggregate exposure term in `advanceHerdForTick` for herd detail (severity x density) into `settleMortality`; leave detail-tier SEIR bit-identical.

**Positive regression.** One diseased steer under herd detail: assert pen hazard/mortality rises and quarantine warning appears.

**Negative regression.** Clean pen: assert no exposure term and unchanged baseline standard state; detail-tier results identical.

## Resolved since prior audit

- **FEED-01 (High, manure economics unposted)** — RESOLVED: paid `remove_manure` handler now calls `manureHandlingEconomics`, posts handling cost, reduces `manureKg`, stamps care (`src/farmbench/tools/livestock/registry-livestock.ts#removeManureLivestock`).
- **FEED-02 (High, fire gap)** — STILL OPEN: no fire consumer found again this wave (`see FEED-C-01`).
- **FEED-03 (Medium, processor_queue hidden)** — RESOLVED: `processor_queue` now advertised in `MANAGE_LIVESTOCK_ACTIONS` and dispatched to `manageProcessorQueue` (`src/farmbench/tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS`).
- **FEED-04 (Medium, disposal opt-in)** — STILL OPEN: gating confirmed again this wave (`see FEED-C-02`).
- **FEED-05 (Medium, herd-detail SEIR partial)** — STILL OPEN: aggregate-only spread confirmed again this wave (`see FEED-C-03`).

Resolved: 2; still open: 3.

## Verified as current (not findings)

- `beefCarcassGradeForHerd` derives grade from persisted weight/ration/health/disease; caller `grade` ignored — `src/farmbench/engine/livestock-processing.ts#beefCarcassGradeForHerd`.
- `processorDeliveryAcceptance` refuses on quarantine, welfare floor, weight, and slot; capacity gate bounds daily head — `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`.
- Live, product, and processing outlets share `livestockSaleGate`/`lotFoodSafetyBlock`/`livestockResidueTest` before cash moves — `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`.
- `lotConsumptionBlock`/`UNSOUND_LOT_GRADES` block condemned grades at donation and neighbour outlets — `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`.
- Caller clear flags inert via `withdrawalTicksRemaining` and `IGNORED_MOVEMENT_CLEAR_FLAGS` — `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining`.
- `removeHeadAndValue` enforces integer head and value conservation — `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`.
- `settleDueProcessing` cashes due processing receivables once from persisted scheduled items — `src/farmbench/engine/market-system.ts#settleDueProcessing`.
- `vaccineEfficacy` gates `runHealthDiagnostic`; fridge excursion can zero effective coverage — `src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy`.
