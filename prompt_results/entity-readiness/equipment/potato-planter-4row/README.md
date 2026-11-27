# Potato planter (4-row) — standalone FarmBench entity audit

**Entity:** `potato_planter_4row` ("Potato planter (4-row)"), catalog `equipment.json:719-744`.
**Method:** source-first read-only audit of current `src/`, grounded in `lat.md/` design docs, root `README.md` and `CHANGELOG.md`. No `bun test`, no full check chain, no live provider, and **no dispatcher probe was run** — runtime behavior is uniformly **not re-probed**. Prior audits were consulted only after findings were formed from source; they neither establish status nor supply evidence here.

## Verdicts

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partial** — identity, price triplet, acquisition cash/lead, used-condition math, wear/breakdown/service, repair, fuel, resale/auction and NAV are source-verified live; crop-scope enforcement for `plant`, calibration consequences, catalog rate authority, machinery schema exposure, lease return and un-lay-up are broken or absent. |
| Economic viability | **Not established** — no fixed-seed 365-day dispatcher run was performed (not authorized), and no entity-specific profitability is claimed. Source arithmetic additionally shows caller-controlled rate and free condition restoration distort the cost basis, so a reference profit figure could not prove this machine's profitability even if one existed. |

**Evidence classes used:** every material claim below is **source-verified** (current `src/`) unless explicitly marked **committed-artifact** (the dated `CHANGELOG.md`/`lat.md` snapshot) or **historical** (a prior audit used only for ID continuity). No claim is **runtime-probed**.

**Scope guardrails honoured:** the potato harvester, grain planters, livestock, bees, orchard, greenhouse, processing and employee management are out of scope except for the tractor/operator/seed/fert/fuel/field/buyer inputs the planter needs.

## Findings by severity

Critical **2** / High **5** / Medium **6** / Low **2** (15 findings). Full detail, exact fixes and regression scenarios: `findings-and-fixes.md`.

- **PP4-01 Critical** — planter calibration lapse is a notice, never a stand consequence (also silent on a never-calibrated machine).
- **PP4-02 High** — `[potato]` crop scope is not enforced on `plant` work orders; corn/soy/sugar-beet can bind the potato planter.
- **PP4-03 High** — catalog 3 m / 3 ac/h never govern work rate; width/speed are caller-controlled.
- **PP4-04 Critical** — generated provider schemas omit the machinery handler arguments needed to actually use used/financed/options, repair variants, refuel and auction reserve.
- **PP4-05 High** — leased planter never returns; zero-basis asset persists and the `leased` sale guard never fires.
- **PP4-06 High** — `calibrate_equipment` without `kind` is a free, unlimited +1 condition exploit.
- **PP4-07 Medium** — no un-lay-up transition; `laidUp` is never cleared and the binding gate ignores it.
- **PP4-08 Medium** — the 200 lb/ac potato N recommendation is not exposed to the agent.
- **PP4-09 Medium** — 28-day lead is disclosed only after ordering; late orders are accepted, not rejected with a specific reason.
- **PP4-10 Medium** — seed is consumed for queued orders that may auto-cancel, and `seedUnits` is not integer-checked.
- **PP4-11 High** — the frost gate is caller-controlled via `forecastMinC`.
- **PP4-12 Medium** — the 500 km service interval has no live caller in the standard ruleset.
- **PP4-13 Medium** — frozen/trafficability ground is gated at order creation, not at the Night wear pass.
- **PP4-14 Low** — `lat.md/seed-populations.md` referenced by the prompt does not exist (source module is `catalog/seed-populations.ts`).
- **PP4-15 Low** — repair-yard skill gate is bypassed by the `W-owner` default.

## Stage documents

Each stage document carries: an evidence matrix (gate / source symbol / evidence class / result), the full trace from public tool + exact schema through registration, availability, handler, engine mutation, scheduler/Night caller, persisted state + invariants, observation/alert and ledger/NAV settlement, plus the stage verdict and linked findings.

1. `stage-1-identity-catalog-discovery.md`
2. `stage-2-acquisition.md`
3. `stage-3-work-enablement-compatibility.md`
4. `stage-4-field-conditions.md`
5. `stage-5-calibration.md`
6. `stage-6-operation-capacity-refuel.md`
7. `stage-7-wear-service-breakdown.md`
8. `stage-8-repair-parts.md`
9. `stage-9-layup-coldstart.md`
10. `stage-10-crop-enterprise.md`
11. `stage-11-resale-auction-nav.md`
12. `stage-12-failure-modes-recovery.md`
13. `stage-13-profit-invariants-repeatability.md`

## Cross-cutting trace (source-verified)

`TOOL_REGISTRY` (`tools/registry.ts:380-429`) → `providerVisibleTools` (`:520-522`) / `exportToolSchemas` (`:586-644`) → `availableToolsForState` (`:498-517`) → `validateToolArgs` (`runner/tool-validation.ts:39-64`) / `normalizeToolArgKeys` (`tools/registry-types.ts:206-305`) → `invokeTool` (`runner/dispatcher.ts`; not probed) → handler (`tools/registry/machinery*.ts`) → engine mutation (`engine/machinery.ts`, `engine/equipment-acquisition.ts`, `engine/crop-completion.ts`) → scheduler / Night (`engine/scheduler/index.ts:580-720`, `engine/machinery-system.ts:144-340`) → observation (`engine/observe.ts`, `engine/observe-alerts.ts`) → ledger / scoring (`engine/ledger.ts`, `engine/scoring.ts:461-571`) → invariants (`engine/state/invariants.ts`, enforced each tick at `engine/tick.ts:103`).

Fixed persona for any future evidence: seed **not selected** (no probe authorized), ruleset **standard**, opening scenario **catalog opening farm**, horizon **365 days**. No seed-1 profitability inference is made. See `verification.md`.
