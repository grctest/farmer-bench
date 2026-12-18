# Verification record — mineral-and-copper-safety farmer

## Method and constraints

- **Source-first static audit.** Read the required design docs first (all non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`; focus on `livestock-systems.md`, `nutrient-herd-detail.md`, `livestock.md`, `compliance-trade.md`, `finance.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `validity-evidence.md`, `lat.md`, `provenance-integrity.md`). Then re-derived reality from current `src/farmbench`.
- **No tests / no harness:** no `bun test`, no check chain, no CI, no live model provider.
- **No dispatcher probe:** the optional fixed-seed public-dispatcher probe was not authorized; **runtime behavior was not re-probed**. Static file/symbol evidence only.
- Prior reports (`prompt_results/agent-readiness-v6/colostrum-neonatal-farmer/*`) were read only as **historical** leads; the target folder was absent at start (created by this run).
- **Labels:** every material claim is **source-verified**; committed artifacts are labelled **committed-artifact** and historical text **historical**. There is no **runtime-probed** claim in this report.

## Symbol checklist (section 4 of the prompt)

| Required symbol | Current owner / lines | Live caller(s) | Verification |
|---|---|---|---|
| `mineralBalancingDose`, `applyMineralTick`, `supplementMinerals`, `setMineralDeficiencies`, `mineralStatus`, `mineralBalanceReport` | `livestock-nutrition.ts` 316-333, 163-195, 238-269, 272-281, 215-235, 348-369 | follow-up handler; `livestock-tick.ts` 321; observe/get tools | source-verified; all live |
| `assessCopperPoisoning`, `assessCopperRisk`, `applyCopperPoisoning`, `COPPER_TOXICITY_WITHDRAWAL_DAYS`, `COPPER_DOSING_PER_HEAD_CAP` | `livestock-nutrition.ts` 558-635, 675-699, 781-903, 95, 105 | minerals/feed handlers, Night dose, observe/alerts, consultation, sale gate | source-verified; open gaps MC-01/MC-02 |
| `bodyConditionScore`, `bcsTrend`, `feedHazardTrigger`, `feedHazardHealthFactor`, `withdrawalTicksRemaining` | `livestock-depth.ts` 18, 44, 91; `livestock-health.ts` 262, 176 | `get_welfare_report`, `track_condition`, `livestock-tick.ts` 1474/1464, sale gate | source-verified; live |
| `conditionDrift`, `dailyMortality`, `assessFeedHazard`, `advanceHerdForTick` | `livestock-reserves.ts` (via `livestock.ts` 305), `livestock-tick-helpers.ts` 448, `livestock-ration.ts` (via `registry-livestock.ts` 720), `livestock-tick.ts` 727 | live tick chain | source-verified; prior "no live caller" refuted |
| `manageLivestockFollowups`, `manageLivestock`, `w3ReadToolEntries`, `animalCareToolEntries` | `registry-livestock-followups.ts` 86; `registry-livestock.ts` 251; `w3-read-tools.ts` 673; `animal-care.ts` entries | registry assembly | source-verified; aliases handler-level, not advertised (MC-04) |
| `livestockSaleGate` + every outlet | `livestock-sale-gate.ts` 471; callers: `registry-livestock.ts` 2648, `registry-livestock-sales.ts` 419/1392, `animal-care.ts` 1283, `registry-livestock-depth.ts` 285/528, `markets.ts` 1533 | 7 outlets | source-verified; all call the gate; tier divergence MC-02 |
| `buildObservation`, `observe-views.ts`, `observe-alerts.ts` | `observe.ts`; `observe-views.ts#herdWithdrawalClocks` 3935; `observe-alerts.ts` 3176/3187/4170 | provider observation | source-verified; individual copper withdrawal absent from treatment-only readouts (MC-02) |
| `postLedgerEntry`, `scoreFarmRun`, `livestockNavValueCents`, `assertStateInvariants` | `ledger.ts` 150; `scoring.ts` 1291; `zone-observability.ts` 321; `state/invariants.ts` 127 | handler/tick/snapshot | source-verified; balanced postings, bounded NAV ratios |
| `WELFARE_MINIMUM_STANDARD`, `assessCopperRisk` (new) | `livestock-welfare.ts` (per `lat.md/livestock-systems.md` 71); `livestock-nutrition.ts` 675 | welfare/gates/read tools | source-verified |

## Cross-checks performed

- **Duplicate registrations / shadow entries:** `TOOL_BY_NAME` throws on duplicates (`tools.md`); `assess_mineral_status`/`assess_copper_risk` appear once in `w3ReadToolEntries`, spread once into `observabilityToolEntries` (`observability.ts` 2922). `manage_livestock` appears once in `livestockToolEntries`. No placeholder tool is marked `placeholder:true` (`lat.md/tool-plumbing.md`). `supplement_minerals` is an action alias only, not a tool (MC-03).
- **Schema parity:** `fallbackArgKeysFor('manage_livestock')` merges recorded keys + `COMMON_TOOL_ARG_KEYS` + V6 action keys; `quantityKg`, `inventoryLotId`, `deficiencyFlags`, `clearDeficiencies` are declared; `allowHazard` is not (MC-04). `assess_copper_risk` declares `herd_id`/`product_id`/`quantityKg`.
- **Caller-forged labels:** `moldRisk` in feed handler lowers/echoes only; assay from lot authoritative (`registry-livestock.ts` 697-719). `clearDeficiencies` and caller `deficiencyFlags` ignored (stage 3). Grade/price attestation keys rejected/echoed by `tool-validation.ts#ECHOED_SOURCE_ARG_KEYS`.
- **Fractional quantities:** `mineralsFollowup` accepts finite positive `quantityKg ≤ lot.quantity`; kg lots are naturally fractional — consistent with `MINERAL_KG_PER_HEAD_DAY = 0.02`; no integer-only requirement is published for minerals.
- **Duplicate ids:** `copperDoseStamps` unique and ≤16 (`invariants-livestock.ts` 169-180); treatment ids `TRT-<herd>-<tick>-copper-<qty>kg` can repeat on a same-tick repeat dose (MC-01). Notice ids use `uniqueNoticeId`.
- **All-outlet withdrawal parity:** 7 `livestockSaleGate(` callers listed above; unscoped live/product paths and scoped individual paths share one gate. `food-safety.ts#matchingWithdrawalActive` is a group-treatment-only secondary gate used by residue tests/readouts (MC-02 observability dimension).
- **Rollback:** invalid lot/unit/quantity return before the inventory debit (`mineralsFollowup` 706-732); batch calls apply independently with no batch rollback (`tools.md#Dispatcher sessions`); dispatcher idempotency keys combine `callId` + content hash.
- **Persistence across tick/phase/year:** mineral stamps use `yearIndex/day`; treatment withdrawal uses absolute ticks; `copperWithdrawalUntilDay` uses a 365-day ordinal; `assertStateInvariants` and `assertLedgerBalanced` guard snapshots; no stale cover or withdrawal survives a year boundary by static inspection.
- **Economics / NAV:** `livestockNavValueCents` caps head ratio at 1.5× and health/condition at 1.2×, falls back to raw `valueCents` when opening head/value ≤0; `postLedgerEntry` enforces debit=credit and monotonic `POST-` ids; vet fee posted once, `finance.cashCents` re-derived from ledger. No money mint in the single-dose path; double head/value write-down in MC-01 is value destruction, not minting.

## Source-derived arithmetic (no runtime)

- `MINERAL_KG_PER_HEAD_DAY = 0.02` → daily need = `head × 0.02` kg; per tick = `/4` (`livestock-nutrition.ts` 168, 233). Balancing requires reserve ≥ `2 × daily need` (`mineralBalancingDose` 325).
- Copper dose: `doseMgPerHead = quantityKg × copperMgPerKg / head`; severity = `min(1, dose/50)`; deaths = `floor(head × severity × 0.2)`; vet = `5,000 + 750×head` cents; withdrawal = 28 days / 112 ticks (`livestock-nutrition.ts` 82-99, 601-633).
- Withdrawal math: `withdrawalTicksRemaining = max(0, start + withdrawal − currentTick)` (`livestock-health.ts` 176-184); individual stamp `untilTick = yearIndex×1460 + day×4` (`livestock-cohorts.ts` 759-770). At phase `p`, the group course expiry can be up to `p` ticks later than the individual stamp — a ≤3-tick discrepancy, not material.
- Cap: `COPPER_DOSING_PER_HEAD_CAP = 100`; `infectedHead` uses `min(head,100)`; individual stamps use `min(individuals.length,100)`; above the cap a disclosure is published but (individual branch) no group course is persisted (MC-02).

## Verdict reconstruction

- **Technical:** 5 of 7 stages fully functional; stages 4 and 5 partially functional → **Partially functional** overall.
- **Economic:** **Not verifiable** (no probe, no persona lens, generic reference unprofitable, no direct revenue from balancing).
- **Findings:** 0 Critical / 1 High / 1 Medium / 2 Low.

## What was deliberately not claimed

- No claim that any dispatcher path succeeds under a fixed seed — runtime was not re-probed.
- No claim of persona profitability; the committed scripted-year reference (seeds 1-3, all unprofitable) is provenance context only (**committed-artifact**).
- No re-reporting of the two resolved items (caller-forged flags; dead hazard helpers) as open.
