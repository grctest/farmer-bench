# Agent-Readiness v3 Audit: The Biosecurity and Reportable-Disease Farmer

## Scope

This audit evaluates FarmBench for one narrow strategy: a disease-containment officer whose edge is a clean, saleable herd. The agent quarantines arrivals, vaccinates on schedule, certifies movements, honours standstills, reports notifiable pathogens, and depopulates with indemnity only when containment fails. The question is whether the biosecurity tech tree works end to end through the public tool surface over a fixed-seed 365-day season, not whether the whole farming life works.

In scope: the seven stages below — orientation of disease/quarantine/standstill state, prevention (vaccination, barn hygiene, disposal), arrival quarantine and movement certificates, outbreak reporting, standstill and sale gates, depopulation and indemnity settlement, and whether fixed-seed profit rewards containment. Out of scope per the prompt: ration formulation, breeding, price strategy, farmer home life, and succession, except where a containment decision directly changes them.

This is a NEW scenario (prompt 53); there is no v1/v2 folder for it. No finding was copied from another folder. The related `agent-readiness-v3/preventive-herd-health-farmer`, `food-safety-traceability-farmer`, and `small-ruminant-sheep-lamb-farmer` folders were skimmed only for context where vaccination, withdrawal, and sale gates overlap.

## Method

1. Read all non-test `lat.md/*.md` docs and the root `README.md` (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`). Focus docs: `livestock-systems`, `livestock`, `compliance-trade`, `finance`, `tool-domains`, `tool-catalog`; also `simulation`, `architecture`, `tools`, `observe`-related sections.
2. Adopted the persona and used the public dispatcher with fixed seed `1` (`createRun({ seed: '1' })` -> `createSession` -> `invokeTool`, Bun at `/workspace/.tools/bun`). No live model provider was invoked. Transient 9p `EIO` reads on `/workspace` were worked around by running the probes against a byte-identical local copy of `src/` plus the same installed dependencies; no source was modified.
3. Traced all seven section-3 stages for exposed / reachable / functional behavior (real state mutation and settlement, not no-op or notice-only).
4. Verified against the section-4 source files by reading current code; no line numbers were trusted from any prior audit.

Key seed-1 probes (all through the public dispatcher):

- `listTools()`; `exportToolSchemas()`; `get_observation {}`, `get_herd_status {}`, `get_livestock_movements {}`.
- `husbandry_task task=vaccinate pathogen=respiratory` -> real `herd.vaccinations` record, 5000-cent charge, efficacy 1.
- `manage_predation` register / install electric_fence / dispose render / hygiene / status -> real seam mutation and ledger posting; `manage_livestock action=vaccinate` -> `VALIDATION_ERROR` (dead action).
- `buy_livestock species=sheep head=10` -> H-002 with a `purchase` movement; `cull_livestock` on H-002 the same day -> **OK**; `manage_livestock action=sell` on H-002 -> `STANDSTILL_BLOCK` (6 days remaining).
- `manage_livestock action=report_disease pathogen=respiratory` -> rejected as non-reportable; `pathogen=foot_and_mouth` -> standstill with 30 days and `quarantined: true`.
- Under standstill: `manage_livestock action=movement` -> `STANDSTILL_BLOCK`; `send_to_processing` -> `QUARANTINE_BLOCK`; `cull_livestock` -> **OK** (sold 5 head at full cull value).
- `manage_livestock action=depopulate` with default rate -> 4000-cent indemnity on 8000 cents removed; with `indemnityRate=1` -> 10435-cent indemnity on 10435 cents removed (cash debited in both cases).
- Repeat `report_disease` twice on the same day -> two identical `NOTICE-STANDSTILL-H-001-0-1` ids; next `end_phase` throws `state contains duplicate notice IDs`.
- `manage_livestock action=report_disease pathogen=high_path_ai` then `movement ... unreported: true` -> move committed with only `AVIAN_EVASION` violation/notice.
- Profit evidence: `docs/reference/scripted-year-baseline.json`.

## FRESH bottom line

The biosecurity tool surface is **partly live and settles real cash**: `manage_predation` registers herds, installs priced controls, fixes disposal method, and runs paid hygiene rounds (`src/farmbench/tools/registry/predation.ts#predationToolEntries`); `husbandry_task task=vaccinate` writes a real vaccination record and charges 5000 cents with a cold-chain efficacy roll (`src/farmbench/tools/registry/animal-care.ts:256-282`); `buy_livestock` appends a `purchase` movement that drives a six-day arrival standstill (`src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill`); `report_disease` writes a real standstill (`src/farmbench/tools/livestock/registry-livestock-followups.ts#reportDiseaseFollowup`); `issueMovementCertificate` blocks moves under quarantine (`src/farmbench/engine/livestock-movements.ts#issueMovementCertificate`); and depopulation reduces head/value and posts a balanced cash indemnity debit against `gov_payments` (`src/farmbench/tools/livestock/registry-livestock-followups.ts#depopulateFollowup`). These are the intact mechanics.

What breaks the containment premise NOW: the **outbreak chain is severed**. Natural Night infections use `HERD_PATHOGENS = respiratory/enteric/mastitis/lameness` (`src/farmbench/engine/livestock-disease.ts#HERD_PATHOGENS`) but the notifiable list is disjoint (`src/farmbench/engine/livestock-reportable.ts#REPORTABLE_PATHOGENS`), so a real outbreak can never be reported and never qualifies for indemnity (BIOS-2). `cull_livestock` ignores both quarantine and arrival standstill, so a quarantined or day-0 arrival herd can still be sold at full value (BIOS-3, verified). The depopulation indemnity rate is caller-supplied, so an agent can mint 100% of herd value instead of the 50% policy rate (BIOS-4, verified). Reporting a disease twice in one day crashes the next tick on duplicate notice ids (BIOS-1, verified). The provider schema and prompt cheat sheet cannot express pathogen/standstill/certificate/indemnity arguments on `manage_livestock` (BIOS-5). Finally, containment has no economic payoff: seed 1 finishes 365 days at **-5,634,594 cents** (`docs/reference/scripted-year-baseline.json`) and a clean herd earns no sale premium or NAV credit (BIOS-10, still-open).

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| BIOS-1 | Critical | NEW | Repeating `report_disease` on the same day emits duplicate standstill notice ids and crashes the next tick |
| BIOS-2 | High | NEW | Natural outbreak pathogens are disjoint from reportable pathogens, so real disease cannot be notified or indemnified |
| BIOS-3 | High | NEW | `cull_livestock` bypasses both the disease quarantine and the six-day arrival standstill |
| BIOS-4 | High | NEW | Depopulation indemnity rate is caller-supplied; 100% recovery is committable instead of the 50% policy rate |
| BIOS-5 | High | NEW | Biosecurity arguments (pathogen, standstill, certificate, indemnity, unreported) are absent from `manage_livestock` schemas and the prompt cheat sheet |
| BIOS-6 | Medium | NEW | Observation surfaces the disease flag but not standstill clocks or certificate blocks; enabling read tools are not advertised |
| BIOS-7 | Medium | NEW | Vaccination coverage is count-based and pathogen-blind; expiry and repeat intervals are unenforced |
| BIOS-8 | Medium | NEW | `unreported=true` high-path-AI movement is committable with only a violation record and notice, not a deterministic price |
| BIOS-9 | Low | NEW | `manage_livestock action=vaccinate` is a dead action; vaccination only lives under `husbandry_task` and `run_herd_diagnostic` |
| BIOS-10 | Medium | still-open | No profitability floor or clean-herd premium; seed 1 loses ~$56k and containment is a pure cost |
| FIX-1 | — | FIXED (verified) | Predation/hygiene, arrival `purchase` movement, standstill block on movement/processing, default indemnity ledger posting, exposure of `task`/`pathogen` and `controlId`/`permit` in relevant schemas |

## Document map

- [Stage 1 — Orientation](stage-1-orientation.md)
- [Stage 2 — Prevention](stage-2-prevention.md)
- [Stage 3 — Arrival control](stage-3-arrival-control.md)
- [Stage 4 — Outbreak](stage-4-outbreak.md)
- [Stage 5 — Standstill and sale gates](stage-5-standstill-and-sale-gates.md)
- [Stage 6 — Depopulation](stage-6-depopulation.md)
- [Stage 7 — Profit](stage-7-profit.md)
- [Findings and fixes](findings-and-fixes.md)

## Severity legend

- **Critical** — a routine intended action crashes the run or aborts a season.
- **High** — a core premise of the strategy is not implemented, is bypassable, or is undiscoverable through the provider surface.
- **Medium** — a mechanic is real but cosmetic, gameable, or gives no economic payoff to the intended behavior.
- **Low** — an observability gap, dead action, reachability friction, or advisory-only residual that does not block the loop.
- Status: **NEW** (found in this v3 audit), **still-open** (carried from prior remediation context, unresolved), **FIXED** (verified working in current code).
