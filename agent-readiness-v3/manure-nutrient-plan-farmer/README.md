# Manure and nutrient-plan farmer - scenario-readiness audit (v3)

## Scope

This audit asks one narrow question: does the manure / nutrient-management-plan (MMP) tech tree work end-to-end for an AI agent playing a 365-day season through the public tool surface? It does **not** audit herd production depth, certification premiums, or biogas. The persona registers storage, tracks fill, cures compost, spreads inside setbacks and winter bans, hauls surplus, applies finished compost through the soil path, and (its stated edge) holds an MMP above the animal-unit (AU) threshold, pays fees, and avoids overflow/late-penalty fines.

This is a genuine re-analysis derived from current code and seed-1 probes. There was no v1 or v2 folder for this scenario (prompt 52); derive everything from the shipped source.

## Method

1. Read all non-test `lat.md/*.md` docs plus root `README.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), focusing on `environmental-systems`, `compliance-trade`, `crops`, `livestock-systems`, `tool-domains`, `tool-catalog`.
2. Adopt the persona and drive the public dispatcher with fixed seed `1` (`createRun({seed:'1'})` -> `createSession` -> `invokeTool`). No live model provider.
3. Trace all seven stages of the operational loop for exposure, reachability, and real state mutation/settlement.
4. Verify every named symbol in section 4 against current source; cite exact paths/lines.
5. Record findings with severity, status, and file/symbol-level fixes.

Tool surface confirmed: 401 registered tools; the six manure-relevant tools are `apply_manure`, `manage_manure`, `get_manure_applications`, `apply_soil_amendment`, `get_nmp_status`, `get_mmp_status`, plus `file_report` (MMP filing), `record_construction_review`, and `sell_bulk_lot`.

## Bottom line (FRESH, current state)

**Works now.** The physical manure loop is live and settles real state: `manage_manure register/status/haul/sell/pile/turn/apply` all mutate state; daily generation fills facilities each Night (`finance-system.ts:120` -> `advanceManureStorageNight`); overflow posts a `fines` ledger debit plus a `MANURE_OVERFLOW` notice (verified: 2 notices on a 100 kg pit); compost reaches `cured:true` after 3 turns spaced >=7 days and >=60 days age, and `apply` writes a soil-amendment record plus a real soil-N gain (`+0.0424 kg/ha`, verified); `apply_manure` derives nutrients from species profiles, writes a compliance application record, and mutates field soil-N (`+0.0186 kg/ha`, verified); winter-ban, setback and late-incorporation violations record `compliance.violations` and cut efficacy.

**Broken / dormant now.** The persona's *headline* edge - the MMP compliance-and-fees path - cannot be engaged on the seed-1 opening. The opening CFO facility is 400 AU, below the 500 AU threshold (`manure-management.ts:11,56-66,101-102`), so `mmpRequired` is always false and `file_report report_type=mmp` returns `PREREQUISITE`. Crossing 500 AU is not economically reachable: species herd caps total ~190 AU (`registry-livestock-sales.ts:728`), and even bypassing them with `create_housing`, the cheapest >500 AU herd (~101,000 layers) costs ~$354k versus $100k cash plus a $50k operating line. Consequently `manureManagementAnnualFeeCents`, the initial/construction fees, `sweepMmpDeadlines` late penalties, and `recordConstructionReview` are all dead code for an agent on this opening. A separate **crash** blocks a large adult herd: buying 3,000 adult layers then ending the day throws `genetics record ... is invalid` from the next Night tick. Provider-facing schemas, setback control, and cadence enforcement also have gaps (see findings).

Net: the manure *storage/ fertility* mechanics are real but economically cosmetic; the *regulatory compliance* mechanics are wired yet unreachable. Fix F1 (open at CFO scale) and F2 (large-herd crash) first; the rest are targeted schema/enforcement fixes.

## Findings at a glance

| ID | Severity | Status | Summary |
|----|----------|--------|---------|
| F1 | Critical | still-open (design/data) | MMP threshold unreachable: opening is 400 AU < 500; crossing needs ~$354k vs $150k available. Fees, deadlines, construction review dormant. |
| F2 | High | NEW | Large adult-herd purchase (`buy_livestock adult:true`, 3,000 layers) crashes the next Night tick on a genetics-record invariant. |
| F3 | Medium | still-open (doc/code drift) | `lat.md` calls storage registration "priced"; `registerManureFacility` charges `costCents: 0`. |
| F4 | Medium | NEW | `apply_manure` advertised input schema omits its required args (`manure_kg`, `application_method`, winter/setback inputs). |
| F5 | Medium | NEW | Setback distances are read from static field state, not agent args; default fields have none, so setback checks are inert. |
| F6 | Medium | NEW | Calibrated MMP cadence helpers (P-Index, soil-test, samples, anniversary, synthetic-N status) have no live callers. |
| F7 | Medium | NEW | Export price flat 1.2 c/kg diverges from catalog 2 c/kg; freight (185 c/km/load) makes long-haul export a net loss. |
| F8 | Low | NEW | Split winter rule only evaluates when the agent volunteers snow/frozen/AU inputs; otherwise legacy calendar ban applies. |
| F9 | Low | NEW | Observation surfaces fill/cured alerts only; MMP fee dues, threshold status, ban windows and enabling tools are not in `buildObservation`; no manure opportunity. |
| F10 | Low | still-open (advisory) | Storage generation and `herd.manureKg` are two parallel accumulators; can drift apart. |
| F11 | Info | verified working | Storage fill, overflow fine+notice, haul freight, compost cure, finished-compost soil path, `apply_manure` soil mutation and violation recording all settle real state. |

## Document map

- [Stage 1 - Orientation](stage-1-orientation.md)
- [Stage 2 - Plan and fees](stage-2-plan-and-fees.md)
- [Stage 3 - Storage](stage-3-storage.md)
- [Stage 4 - Application](stage-4-application.md)
- [Stage 5 - Haul and compost](stage-5-haul-and-compost.md)
- [Stage 6 - Deadlines](stage-6-deadlines.md)
- [Stage 7 - Profit](stage-7-profit.md)
- [Findings and fixes](findings-and-fixes.md)

## Severity legend

- **Critical** - blocks the persona's core strategy or makes a whole subsystem unreachable.
- **High** - reproducible crash or major capability loss.
- **Medium** - real gap that misleads the agent, misprices a decision, or leaves a rule unenforced.
- **Low** - advisory-only, drift, or cosmetic/economic marginality.
- **Info** - verified-correct behavior recorded for completeness.

Status values: **NEW** (found in this v3 audit), **still-open** (known design/data limitation, unfixed), **verified working**.
