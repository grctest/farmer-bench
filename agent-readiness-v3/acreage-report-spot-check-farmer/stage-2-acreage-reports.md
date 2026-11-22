# Stage 2 — Acreage reports

## Intended behavior

Acreage reports bind planted history to programme acres through stable keys. `lat.md/information-programs.md#Programs` names `acreageReportKey` and `programDocumentClosure`; `lat.md/land-water.md#Leases` covers leased ground in reports; `lat.md/tool-catalog.md#Money and risk` lists the program and finance tools.

## What works now (seed 1)

- `file_acreage_report` is exposed in `M/A/E` and writes a real, parseable key `acreage_report:<yearIndex>:<crop>:<filedAcres>` (`src/farmbench/tools/registry/finance.ts#file_acreage_report:1287`, key writer `src/farmbench/engine/programs.ts#acreageReportKey:623`). Probe: `{ crop: 'corn', filedAcres: 20 }` at day 1 returned `OK` with `key: 'acreage_report:0:corn:20'`, `deadlineDay: 137`, `filedDay: 1`; re-filing the same value returned `ALREADY_FILED`; changing to 30 replaced the prior key.
- The same key is written by `apply_grant` when `answers.filedAcres` is supplied (`src/farmbench/tools/registry/programs.ts:611-635`), so a filer can elect and report in one call. Probe: PLC corn election with `filedAcres: 20` produced applications `['arc_plc:PLC:corn', 'fsa_election_day:0:corn:1', 'acreage_report:0:corn:20', 'fsa_acreage_day:0:corn:1']`.
- Reads are consistent on the key seam: `filedAcreageFor` returns the latest filed value for a crop/year (`src/farmbench/engine/programs.ts#filedAcreageFor:658`) and is used by both `postFsaArcPlc` (`programs.ts:967`), `get_fsa_payment` (`finance.ts:1176`) and the crop-loss/prevented-planting tools (`src/farmbench/tools/registry/insurance.ts:286`).
- Leased ground is reportable: the tool description explicitly covers lease-only farms, and seed 1's only 40-acre field is leased (`home_place_40`). Probe: filing 20 acres on that farm succeeded.
- v2 finding CE-10 (deadline mismatch) is FIXED: both the tool and the engine use `FSA_ENROLMENT_DEADLINE_DAY = 30` and `FSA_ACREAGE_REPORT_DEADLINE_DAY = 137` (`src/farmbench/engine/programs.ts:105-110`; tool gate `src/farmbench/tools/registry/programs.ts:518-524`).

## What is broken or missing now

1. **Filing does not bind to planted history at report time.** `file_acreage_report` validates only positive finite acres and a non-negative year (`finance.ts:1311-1323`); it does not compare with field history, base acres, or a standing crop. The binding is deferred entirely to the Day-215 spot check (stage 3). This is tolerable as a design (the spot check is the gate) but means an agent can file arbitrary acres with `OK` and only discover failure months later (AR-01 also hides the failure in the readout).
2. **No late-filing enforcement on the direct tool.** `file_acreage_report` returns `OK` at day 31 and after day 137 with only an informational `deadlineDay`; only the ARC/PLC election path passes through `fsaEligibility` (`programs.ts#fsaEligibility:154`). A late direct report is accepted and is consumed by settlement without any lateness signal.
3. **Bookkeeping keys pollute the stackable set.** The election path writes `fsa_election_day:` and `fsa_acreage_day:` keys that are not excluded by `NON_PROGRAM_PREFIXES` (`src/farmbench/tools/registry/programs.ts:127-142`). With two crop elections these collide in `programStackingAllowed` and block later programmes (AR-02, stage 5).
4. **No dedicated closure step for the filed report** — see stage 4.

## Exact fixes

- Add a read-only preview to `file_acreage_report` (or `get_fsa_payment`) that returns `fsaPlantedAcresForCrop(state, crop, yearIndex)`, `variancePct` and `spotCheck.passed` for the proposed `filedAcres`, so the agent can file accurately in one session rather than waiting for Day 215.
- Mark late direct filings explicitly (e.g. code `LATE_ACREAGE_REPORT` with `filedDay`/`deadlineDay`) or route `file_acreage_report` through the same `fsaEligibility` gate used by `apply_grant`.
- Add `fsa_election_day:` and `fsa_acreage_day:` to `NON_PROGRAM_PREFIXES` in `src/farmbench/tools/registry/programs.ts`, or store election/report days in a dedicated typed state field instead of the applications string array.
