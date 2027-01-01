# The diversified / ancillary-income farmer

Audit of `prompts/scenario-prompts/18-diversified-ancillary-income-farmer.md`, re-derived source-first from the current tree on **2026-12-28**, with fixed-seed public-dispatcher probes on seed `1`.

## Overall verdict

**Functional — all v6 findings remediated (2026-12-31).**

- **Technical support: functional.** Every named diversification, power-export, ancillary and exit tool (17 total, including both power-export names) is uniquely registered, provider-visible, phase-correct and schema-shaped, and the agritourism → field-to-energy → metered export → digester/digestate → ancillary income → NAV → retirement paths exist in source with once-keyed, balanced ledger postings. All eight open findings from the 2026-12-28 audit (F18-02 .. F18-09) are implemented in source and covered by regression tests; F18-01 was already resolved. See "Implementation status" in [findings-and-fixes.md](findings-and-fixes.md).
- **Economic result: unchanged — not viable as a standalone one-season (365-day) profit path by source-derived arithmetic.** A 365-day season captures only one annual energy payment: solar first-year NAV ≈ −330,000 c/acre and wind ≈ −540,000 c/acre (published payback 7.5 / 8.75 years); agritourism, custom work and off-farm wages share a 4,000,000 c season ceiling; the digester is exactly NAV-neutral (`digesterNavDeltaCents() === 0`) and needs the opening 60-head herd raised to ≥100 head. This is an economic-calibration verdict, not a defect.

## Findings disposition (post-remediation)

| ID | Severity | Status | Implementation |
|---|---|---|---|
| F18-09 | Critical | Implemented and verified | `hostAgritourism` posts revenue/labour legs only when non-zero; exhausted caps return `OK` with `revenueCents: 0` |
| F18-02 | High | Implemented and verified | Non-crop cover gate compares the day's cumulative headcount (`AGRITOURISM_NO_COVER_HEADS_PER_DAY`) |
| F18-03 | Medium | Implemented and verified | Conversion is whole-field: sub-area `acres` is ignored/echoed and priced over the whole field |
| F18-04 | Medium | Implemented and verified | `settleBiogasRevenue` gets the `NOT_DUE` due-day gate and a `settleBiogasAtYearEndNight` Night caller |
| F18-05 | Medium | Implemented and verified | `record_ancillary_income` shares the owner-day budget and charges `wellbeing.workedHoursToday` |
| F18-06 | Medium | Implemented and verified | Retiring a digester writes off stranded digestate lots and reports them |
| F18-07 | Low | Implemented and verified | `harvest_dinner.maxHeadsPerDay` lowered to the reachable 19 |
| F18-08 | Low | Implemented and verified | `get_enterprise_status`/`get_upcoming_obligations` expose the decommission/resale split and `accounts_payable` |

## Pre-remediation audit snapshot (2026-12-28)

> Preserved original audit evidence. The verdict, gate summary and findings summary
> below describe the tree **before** the v6 remediation; the current state is the
> "Findings disposition" table above.

### Overall verdict (2026-12-28)

**Partially functional**

- **Technical support: Partially functional.** Every named diversification, power-export, ancillary and exit tool (17 total, including both power-export names) is uniquely registered, provider-visible, phase-correct and schema-shaped, and the agritourism → field-to-energy → metered export → digester/digestate → ancillary income → NAV → retirement paths exist in source with once-keyed, balanced ledger postings. Fixed-seed probes on seed `1` exercised the whole strategy end-to-end over the public dispatcher (including both NAV bases, decommission discharge and a second-year settlement). One Critical harness crash (F18-09), one High gate bypass (F18-02) and four Medium / two Low defects keep this strategy from a clean pass (see [findings-and-fixes.md](findings-and-fixes.md)).
- **Economic result: not viable as a standalone one-season (365-day) profit path by source-derived arithmetic.** A 365-day season captures only one annual energy payment: solar first-year NAV ≈ −330,000 c/acre and wind ≈ −540,000 c/acre (published payback 7.5 / 8.75 years); agritourism, custom work and off-farm wages share a 4,000,000 c season ceiling; the digester is exactly NAV-neutral (`digesterNavDeltaCents() === 0`) and needs the opening 60-head herd raised to ≥100 head. Probes observed the economics but did not run a 365-day profit simulation.

## Header (seed, ruleset, scenario, horizon)

- **Seed:** `1` — fixed-seed public-dispatcher probes executed in-memory (see `probes/probe-18-*.ts`; no live model provider). Runtime claims below are `runtime-probed`.
- **Ruleset:** `realism_v1` (`createSession` → `catalogSystemOptions`; `src/farmbench/runner/dispatcher.ts:451`).
- **Opening scenario:** canonical `standard` `buildStartingState(catalog)`: day 1, year 0, morning; one leased 40-acre parcel `home_place_40` / field `F-001` (annual rent 900,000 c); cash 10,000,000 c; operating line 5,000,000 c; 60-head layer herd `H-001`; no apiary, no energy site, no digester, no power seam, no hired labour.
- **Horizon:** 365 days × 4 phases = 1,460 ticks (`DAYS_PER_CROP_YEAR = 365`, `TICKS_PER_CROP_YEAR = 1460`).
- **Evidence classes:** `source-verified` (current source reads), `source-derived arithmetic` (constant/catalog arithmetic, not proof of execution), `runtime-probed` (seed-1 public dispatcher probes), `committed-artifact` (existing tests read, not run).

### Gate summary (five-step view, pre-remediation)

| Stage | Exposed | Reachable | Executed | Effective | Observable/recoverable | Settled/durable | Repeatable/economical |
|---|---|---|---|---|---|---|---|
| 1 Orientation | yes | yes | n/a | partial | partial | n/a | n/a |
| 2 Agritourism | yes | yes (≥ day 90; >20 heads needs cover) | yes | **High gate bypass** (F18-02) | yes | yes | **crash on cap exhaustion** (F18-09) |
| 3 Field-to-energy | yes | yes (cash or loan) | yes | partial (staged kills field, F18-03) | yes | yes | no (multi-year) |
| 4 Biogas | yes | yes (needs ≥100 head) | yes | partial (no due-day, F18-04) | yes | yes | neutral |
| 5 Ancillary / custom | yes | yes (wage path; custom needs harvest WO) | yes | partial (owner hours, F18-05) | yes | yes | capped |
| 6 Monetization / exit / NAV | yes | yes | yes | partial (stranded digestate, F18-06) | yes | yes | n/a |
| 7 Profit / repeatability | n/a | partial | n/a | no (one-season) | partial | partial | no |

### Findings summary (pre-remediation)

| ID | Severity | One-line |
|---|---|---|
| F18-09 | Critical | Second agritourism event after the phase/season ancillary cap throws `HARNESS_ERROR` |
| F18-02 | High | >20-head insurance gate checked per call, so split same-day events bypass it |
| F18-03 | Medium | Staged field-to-energy conversion blocks cropping on the whole field |
| F18-04 | Medium | `settle_biogas_revenue` has no due-day gate and no Night caller |
| F18-05 | Medium | `record_ancillary_income` ignores the shared owner-hour day and wellbeing hours |
| F18-06 | Medium | Retiring a digester strands digestate inventory in NAV |
| F18-07 | Low | `harvest_dinner` published `maxHeadsPerDay` (24) is unreachable |
| F18-08 | Low | Decommission/resale split and `accounts_payable` are not itemized pre-investment |

## Report contents

- [verification.md](verification.md) — source anchors, probe commands/results, and evidence summary
- [findings-and-fixes.md](findings-and-fixes.md) — F18-01..F18-09 with exact fixes and regression scenarios
- [01-orientation.md](01-orientation.md)
- [02-agritourism.md](02-agritourism.md)
- [03-field-to-energy.md](03-field-to-energy.md)
- [04-biogas.md](04-biogas.md)
- [05-ancillary-custom-work.md](05-ancillary-custom-work.md)
- [06-monetization-exit-nav.md](06-monetization-exit-nav.md)
- [07-profit-repeatability.md](07-profit-repeatability.md)

## Probes

All probes are in-memory, seed `1`, no live model provider, no `bun test`:

- `probes/probe-18-orientation.ts` — stage-1 reads on the opening state
- `probes/probe-18-agritourism.ts` — season, split-call cover bypass, cap-exhaustion crash, `harvest_dinner` band
- `probes/probe-18-field-to-energy.ts` — conversion, crop exclusion, annual settlement, export canonical/alias, retirement, lien
- `probes/probe-18-biogas.ts` — herd gate, build, same-day settlement, digestate, retirement, stranded inventory
- `probes/probe-18-ancillary.ts` — custom offer, `NO_WORK_EVIDENCE`, wage path and caps, owner-hour budget
- `probes/probe-18-nav-repeatability.ts` — NAV bases, second-year settlement, invariant durability across `end_phase`

## Method

- Read all required `lat.md/` documents first, then traced `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants.
- Fixed-seed public-dispatcher probes were run on seed `1`; no live model provider, `bun test`, or full check chain was run. Prior findings were treated only as leads.
- `prior/` was left untouched; `probes/` was added with the probe files listed above.
- No source, test, catalog, configuration or `lat.md/` file was modified.


