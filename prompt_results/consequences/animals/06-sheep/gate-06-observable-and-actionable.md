# Gate 6 - Observable and actionable

Prompt `06-sheep` | Seed `1` | Ruleset `standard` (prompt default; source `realism_v1`) |
Observability `full` | Detail `herd` (prompt default; source `individual`) |
Perturbation `baseline` | Difficulty `standard` | Stance `pragmatist` | Horizon 365/730.

Evidence: **source-verified**; **runtime-probed: none**; prior reports **historical**.

## Trace tuple

- **Public tool/action and schema**: `get_herd_status`, `get_species_status`,
  `assess_copper_risk`, `assess_mineral_status`, `get_observation`, `manage_predation action=status`,
  `sell_product`/`manage_livestock action=sell` refusals.
- **Registration and availability predicate**: reads are phase `*` or `M/A/E`; no state
  prerequisite for the copper dry run.
- **Handler**: `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` (`get_herd_status`),
  `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries`,
  `src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries`,
  `src/farmbench/tools/registry/predation.ts#predationToolEntries`.
- **Engine mutation**: none (read paths).
- **Scheduler/Night caller**: alerts are rebuilt from persisted state each observation.
- **Persisted state read**: care ledger ages, speciesDetail check stamps, paddock load,
  copper stamps/treatments/individual withdrawal, wool shear year, quarantine,
  predation seam.
- **Observation/alert with cause, severity and ids**:
  - `src/farmbench/engine/care.ts#careStatus` publishes `lastFedDays`, `lastWaterDays`,
    `lastBeddingDays`, `lastVetDays`, `lastInspectionDays`, `neglected`,
    `healthPenaltyPerDay` and `reasons`.
  - `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts` publishes due and
    missed hoof/parasite chore rows with `choreId`, `dueDay`, severity and an
    `enablingTool` (`register_species_detail` or `perform_species_chore choreId=...`).
  - `src/farmbench/engine/predation.ts#predationRiskView` publishes band, nightly risk,
    controls, guardian efficacy, carcasses, recovery steps.
  - `src/farmbench/engine/observe-alerts.ts` publishes the sheep wool block (grade,
    daysSinceShear, clipTakenThisYear) and the copper block (band, dose mg/head,
    margin, recommended product, withdrawal countdown and cause).
  - `PADDOCK_PARASITE_LOAD` at load >= 0.3 with the FEC target; `HERD_ATTRITION`
    realized loss; `HERD_PREVALENCE`; `SPECIES_CHORE_MISSED`.
  - `src/farmbench/engine/livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES` plus
    `#livestockSaleEnablingTool` map each refusal to a tool.
- **Recovery action**: named in the alert (`manage_livestock action=feed`,
  `perform_species_chore`, `manage_predation`, `manage_livestock action=drench`, etc.).
- **Buyer/disposal gate**: the same codes are returned by the sale tools.
- **Ledger/NAV settlement**: none at read time.
- **Exact source symbol and evidence class**: symbols above are **source-verified**;
  coverage claims in `lat.md/livestock*.md` are **committed-artifact**.

## Caveats

- The `PADDOCK_PARASITE_LOAD` notice (`src/farmbench/engine/livestock-tick.ts`, lines
  965-977) carries no `enablingTool` field even though its text names a drench.
- The `HERD_ATTRITION` notice always sets `enablingTool: 'manage_predation action=install controlId=electric_fence'`
  even when the realized loss is parasites or heat (the message itself says
  "manage_predation ... or manage_livestock action=drench"). A text-only agent is pointed
  at the wrong remedy for a parasite-only loss (F13, Low).
- Pen-cleaning overdue is now species-generic (`src/farmbench/engine/care.ts#penCleaningDueDays`
  has no species guard), resolving the prior audit's SH-04.

## Verdict

**PASS with caveats.** Cause, severity, affected herd id, deadline and a recovery tool are
published for every audited sheep failure except the two notice-actionability defects
above.
