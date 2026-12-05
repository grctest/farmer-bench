# Findings and fixes — biosecurity-disease farmer (53)

Severity per prompt §6. Fixes are proposals only; regressions proposed, not run.

## BF-A — High — Reportable standstill (+depopulation indemnity) is caller-creatable on a healthy herd
- Evidence: `registry-livestock-followups.ts:393-448 reportDiseaseFollowup` — only HPAI gated, and by unchecked non-empty `evidenceArtifactId` (`:399-416`); other reportables from `REPORTABLE_PATHOGENS` (`engine/livestock-reportable.ts:17-28`) accepted with no live-outbreak/evidence check; `orderStandstill:201-269` stamps disease; `depopulationPlan:329-381` pays 50%.
- Fix: in `reportDiseaseFollowup`, for **all** `isReportablePathogen` values require `herd.disease?.pathogen===pathogen` (live outbreak) or a verifiable state artifact (e.g. diagnostic task result / lab notice id present in state — validate existence, not non-emptiness); record `source:'live_outbreak'|'verified_artifact'` on the order and gate `depopulationPlan` on it. Symbols: `registry-livestock-followups.ts#reportDiseaseFollowup`, `livestock-reportable.ts#orderStandstill/#depopulationPlan`.
- Regression (+): herd with live `foot_and_mouth` disease → report succeeds, depopulate pays 50% once. (−): healthy herd, `pathogen:'foot_and_mouth', evidenceArtifactId:'anything'` → `PRECONDITION_FAILED`, herd.disease unchanged, no indemnity path.

## BF-B — Medium — Evasion fine has no Night backstop (BF-02 residual)
- Evidence: `postEvasionFine` callers only `movementFollowup` (`registry-livestock-followups.ts:268-272`, avian/HPAI permit path) and sale-gate success (`engine/livestock-sale-gate.ts:682-689`). `grep` shows no Night/scheduler caller. Markers can also arrive via `migrateHerdHealthStamps` (`livestock-movements.ts:729-774`) without either caller.
- Fix: add Night sweep (e.g. in livestock tick or finance Night) posting `postEvasionFine` for every herd with `movementEvasionFromHerd(herd)!==null`; keep movementId once-key. Symbols: `livestock-sale-gate.ts#postEvasionFine`, night caller in `labor-system.ts`/`livestock-tick.ts` chain.
- Regression (+): evasion marker present, no sale attempted → next Night posts ≤25,000c fine once, marker key recorded. (−): second Night posts nothing; blocked sale attempts post nothing extra.

## BF-C — Medium — Depopulation defaults to whole herd and leaves no disposal obligation
- Evidence: `depopulationPlan` invalid/zero head → full herd (`livestock-reportable.ts:363-368`); handler defaults 0 (`followups:526-529`); removal appends no death movement and creates no disposal state (`followups:537-566`).
- Fix: require safe-integer `1<=head<=herd.head` (reject otherwise); append `death` movements for removed head with `note:'depopulation'` and stamp a disposal deadline payable via existing disposal paths. Symbols: `livestock-reportable.ts#depopulationPlan`, `registry-livestock-followups.ts#depopulateFollowup`.
- Regression (+): `head:10` on 100-head herd → 90 remain, indemnity on 10, death movement 10. (−): omitted/`head:0`/`head:2.5` → `VALIDATION_ERROR`, herd and ledger unchanged.

## BF-D — Medium — Post-gate failures discard gate-posted evasion fine (auction proven)
- Evidence: auction success uses `gate.state`, but lot-hold/transport/unsold returns use pre-gate `state` (`registry-livestock-depth.ts:283-341,411-416`).
- Fix: thread `gate.state` through all post-gate returns in auction (and audit other outlets for the same pattern). Symbol: `registry-livestock-depth.ts#manageLivestockDepth auction branch`.
- Regression (+): evasion-marker herd, auction unsold → fine posted once, `evasionFinePosted:true` echoed. (−): gate-blocked auction → no fine (unchanged), herd/cash otherwise unchanged.

## BF-E — Medium — Husbandry vaccination stores efficacy 1.0 regardless of cold chain
- Evidence: `animal-care.ts:564-568 vaccinateHerd(candidate,pathogen,clock)` vs default `efficacy=1` (`livestock-disease.ts:365`); diagnostic path passes fridge efficacy (`herd-health-programme.ts:349-354`).
- Fix: pass rolled/stored efficacy into `vaccinateHerd` on husbandry path (and stamp `vaccineColdChain.efficacy`). Symbols: `animal-care.ts husbandry_task vaccinate branch`, `livestock-disease.ts#vaccinateHerd`.
- Regression (+): fridge efficacy 0.5 (5 excursions) → husbandry vaccinate stored record efficacy 0.5, Night coverage halved. (−): efficacy 0 → no record stored, fee still disclosed as ineffective.

## BF-F — Low — Arrival standstill/certificate readouts are herd-wide and concept-split
- Evidence: latest purchase blocks whole herd (`livestock-husbandry.ts:1393-1442`); `standstillStatus` ignores arrival block (`livestock-reportable.ts:285-309`); no-purchase herds auto-certify `CERT-NATIVE-` (`livestock-movements.ts:429-434`).
- Fix: publish arrival daysRemaining in `standstill_status` payload + observation projection; optionally cohort-scope arrival block for animals bought after herd establishment. Symbols: `standstillFollowup`, `livestock-sale-gate.ts` (already correct order).
- Regression (+): buy day 1, `standstill_status` day 2 → active arrival block, 5d remaining. (−): starter herd day 1 → no arrival block, native certificate unchanged.
