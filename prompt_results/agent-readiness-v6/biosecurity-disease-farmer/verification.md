# Verification record — biosecurity and reportable-disease farmer

## What was verified

- One authoritative sale gate: `livestockSaleGate` (`engine/livestock-sale-gate.ts:405`) with ordered checks for clinical sickness, arrival standstill, quarantine, material-vector episodes, standstill/control-zone radius, withdrawal, deadstock, certificate and broiler maturity (`:436-675`).
- Call sites precede mutation at the live-head, product, processor and auction outlets (`tools/livestock/registry-livestock.ts:2599`, `registry-livestock-sales.ts:363,1257`, `registry-livestock-depth.ts:283,517`, `tools/registry/markets.ts:1419`, `tools/registry/animal-care.ts:1293`).
- Head removal in the processor product sale happens only when `schedulePickup` is true, which is exactly when the gate runs (`registry-livestock-sales.ts:1254,1293-1313`).
- Movement certificates are minted from persisted history; caller `certificateId` is echoed as ignored (`engine/livestock-movements.ts:105-121,252-389`; `registry-livestock-followups.ts:156-157,224-228`).
- `appendHerdMovement` keeps the earliest purchase row across ring eviction and `purchaseOnFile.certificateId` survives (`livestock-movements.ts:124-193`).
- Disease advances at Night (`livestock-tick.ts:1103-1132`) and per-head SEIR for detailed pens (`livestock-cohorts.ts:537`).
- Reportable orders are calibrated for `REPORTABLE_PATHOGENS` and ignore caller days (`livestock-reportable.ts:201-269`); HPAI requires a live outbreak or evidence artifact (`registry-livestock-followups.ts:398-419`).
- `depopulationPlan` pays `DEPOPULATION_INDEMNITY_RATE` 0.5 and the handler echoes caller `indemnityRate` as ignored (`livestock-reportable.ts:377`, `registry-livestock-followups.ts:614-618`).
- Evasion fine is `min(25_000, max(0, cash))` (`livestock-sale-gate.ts:344-350`).
- A new order replaces `herd.disease` wholesale (`livestock-reportable.ts:245-253`).
- The Night disease caller does not pass `vaccineEfficacy` (`livestock-tick.ts:1103-1131`); `vaccineEfficacy(state)` is used only by `herd-health-programme.ts:333`.
- Depopulation eligibility uses `isNotifiablePathogen`, which is true for mastitis/lameness/enteric (`livestock-reportable.ts:59-65,333-341`).
- `advancePredationNight` runs from `createLaborSystem` (`labor-system.ts:505`).

## What was NOT verified

- No dispatcher probe, model provider, `bun test`, check chain or `lat` CLI. Runtime is **not re-probed**.
- A full 365-day containment season, outbreak mortality, terminal NAV or persona profitability.
- Exhaustive per-outlet rollback for every auction/processor branch (sampled call sites only).

## rg / grep queries used

- `livestockSaleGate\(`
- `advanceHerdDisease|poultryHpaiDrawEnabled|vaccineEfficacy`
- `advanceAnimalsSeir|saleGateForHerd|export function`
- `procedureAdjustedSaleCents|MOVEMENT_RECORD_CAP`
- `advancePredationNight|predationIntroductionMultiplier|checkBarnHygiene|installPredatorControl|chooseDisposalMethod`
- `headRemoved|livestock\[`
- direct reads of `livestock-disease.ts`, `livestock-reportable.ts`, `livestock-movements.ts`, `livestock-health.ts`, `livestock-sale-gate.ts`, `livestock-cohorts.ts`, `vaccine-efficacy.ts`, `livestock-tick.ts`, the livestock follow-up registry.

## Evidence summary

| Class | Use |
|---|---|
| source-verified | gate order and call sites, certificate minting, Night disease, order/depopulate handlers, findings BF-01…BF-07 |
| committed-artifact | `lat.md/livestock-systems.md`, `lat.md/compliance-trade.md`, `lat.md/finance.md` |
| runtime-probed | none |
| historical | prior BF-01/BF-02/BF-03 notes in the prompt |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.

## Enhancement pass

Re-verified against current source (source-verified):

- Report handler gates only HPAI, and HPAI's artifact id is only length-checked: `tools/livestock/registry-livestock-followups.ts:397-419`.
- `orderStandstill` accepts any notifiable pathogen and replaces `herd.disease` wholesale: `engine/livestock-reportable.ts:208-217, 245-253`.
- Evasion fine is cash-capped and skipped at zero cash; once-key written only on a posted fine: `engine/livestock-sale-gate.ts:344-350, 368-378`; callers `registry-livestock-followups.ts:272`, `livestock-sale-gate.ts:678`.
- Night disease call omits `vaccineEfficacy`: `engine/livestock-tick.ts:1102-1132`; `vaccineEfficacy` callers `engine/herd-health-programme.ts:333`, `tools/registry/animal-care.ts:598`, `tools/registry/herd-work.ts:234`.
- Depopulation guard uses notifiable status: `engine/livestock-reportable.ts:296-309, 333-341`; natural pathogens `:33-65`.
- `respiratory` is in both pathogen sets: `:17-38`.
- Prompt-named docs absent: glob `lat.md/*.md` shows no `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` or `navigation.md`.

Could not re-verify: a full 365-day containment season, outbreak mortality, terminal NAV, persona profitability, and exhaustive per-outlet rollback. Runtime not re-probed (seed 42, current ruleset, standard diversified farm, 365 days).

Queries/reads used: direct reads of `livestock-reportable.ts` (full), `registry-livestock-followups.ts:380-640`, `livestock-sale-gate.ts:330-380`, `livestock-tick.ts:1085-1140`, `livestock-disease.ts:190-310`, `vaccine-efficacy.ts`, `market-sale-paths.ts:474-710`; `grep "evidenceArtifactId|evidence_artifact_id|vaccineEfficacy\("`, `grep "postEvasionFine"`, `grep "advanceHerdDisease\("`, `glob "lat.md/*.md"`.

Evidence-class summary: corrected and new claims are source-verified; none is runtime-probed.
