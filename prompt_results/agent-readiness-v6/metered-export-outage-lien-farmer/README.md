# Agent readiness — the metered-export-outage-lien farmer

**Audit target:** FarmBench `src/farmbench` as read in this re-run, source-first.
**Strategy under test:** one farm whose power-export revenue must survive a multi-day grid outage while the export asset is pledged as loan collateral. No existing scenario combines the outage, the metered export and the lien gate in one season.
**Method:** static source verification only. No tests, no check chain, no live model/provider call, and **no fixed-seed dispatcher probe** (operator withheld authorization). Runtime behaviour was **not re-probed**; every claim below is labelled by evidence class.

## Persona / run selection (recorded before evidence)

| Setting | Value | Why |
|---|---|---|
| Seed | **3** | A published reference/fallback seed; chosen so seed-1 profitability is not assumed. Not used for any runtime claim here. |
| Ruleset | **standard / default** (no optional power-availability NAV bucket, no live-hazard pack, no disaster campaign) | The default path is the one an agent actually gets; the power-availability bucket is opt-in and must not be assumed. |
| Opening scenario | **default opening** — fields + machinery present, no livestock, no energy sites, no power seam, no pledges | Matches the narrow strategy: the agent must convert a field, install backup generation, borrow, pledge, pay off, release, meter and settle. |
| Horizon | **365 days / 1 crop year / 4 phases per day (1,460 ticks)** | A single season; `ENERGY_SETTLEMENT_DAYS = 365` is the last in-season settlement day. Anything with a bearing period beyond day 365 is not reachable. |

**Profitability is not established.** No runtime run was performed. Source arithmetic shows the export tariff (8 c/kWh), the 50% grid-export share and the contracted floor, but that is a price, not a proven profitable season. Seed/ruleset/horizon above are recorded for any future probe.

## Evidence classes used

- **source-verified** — derived from current `src/farmbench` and current `lat.md/` docs read in this session (symbols located with `grep`/direct reads; line numbers are current-source leads, symbols are authoritative).
- **committed-artifact** — committed catalog/JSON data read as dated evidence, not proof of today's runtime.
- **runtime-probed** — **none** in this audit.
- **historical** — the prompt's "current implementation notes" and prior cross-lens audit labels used only as leads; no prior report folder existed in the target path.

## Stage verdicts

| Stage | Gate focus | Verdict | Open findings |
|---|---|---|---|
| 1 | Meter truth | **Partially functional** | MEX-02 (Low), MEX-03 (Low) |
| 2 | Outage | **Fully functional** (with an accrual leak) | MEX-02 (Low) |
| 3 | Critical load | **Fully functional** (standby notice is not the sole effect) | MEX-01 (Low) |
| 4 | Lien gate | **Partially functional** | MEX-04 (**High**), MEX-03 (Low), MEX-05 (Low), MEX-06 (Low) |
| 5 | Release and basis | **Partially functional** | MEX-04 (High), MEX-06 (Low) |

Top blocking finding: **MEX-04 (High)** — `settle_energy_contracts` (`src/farmbench/tools/registry/diversification.ts#diversificationToolEntries`, order 132) posts cash for a converted energy site and credits the export meter with **no lien gate**, so a pledged site can post sale cash before `release_lien`, contradicting the advertised "a pledged site or meter cannot post cash before the release" guard.

## Findings summary (severity-ranked)

| ID | Severity | One-line | Current symbol owner |
|---|---|---|---|
| MEX-04 | **High** | `settle_energy_contracts` posts pledged-site revenue and credits the export meter with no lien guard | `tools/registry/diversification.ts#diversificationToolEntries` (order 132); `engine/diversified-enterprises.ts#settleEnergyContracts` |
| MEX-01 | **Low** | `generatorUsable` accepts a generator with no `generator_auto_transfer` asset | `engine/power-system.ts#generatorUsable` (L148-152) |
| MEX-02 | **Low** | Export meter accrues while the grid is down | `engine/diversified-enterprises.ts#settleEnergyContracts` (L1062-1065) → `engine/power-system.ts#creditPowerExportMeter` |
| MEX-03 | **Low** | The `power_export` lien branch is unreachable (id is not pledgeable) | `tools/registry/diversification.ts#powerExportLienBlock` (L87); `engine/lender.ts#resolveCollateralValueCents` |
| MEX-05 | **Low** | Lien block hardcodes `release_lien`, discarding `lienSaleGuard`'s correct first enabling tool | `tools/registry/diversification.ts#powerExportLienBlock` (L93) vs `engine/lender.ts#lienSaleDecision` (L867-869) |
| MEX-06 | **Low** | Observation/status hardcode `settle_power_export` as enabling tool even when grid down or pledged | `engine/observe-views.ts` (L1799); `tools/registry/operations.ts#get_power_status` (L1030) |

Counts: **Critical 0 · High 1 · Medium 0 · Low 5.**

`findings-and-fixes.md` has the full severity ranking, the **"Resolved since prior audit"** subsection (do not re-report those items as open), exact file/symbol fixes and positive/negative regression scenarios. `verification.md` carries the gate matrix, symbol-caller coverage and evidence discipline.

## File index

- `stage-1-meter-truth.md` — state-derived export metering; caller price/quantity ignored; accrual and reachability gaps.
- `stage-2-outage.md` — seeded `power_outage` event, grid-down window, incident and status disclosure.
- `stage-3-critical-load.md` — generator auto-transfer, fuel burn, chore continuity, reserve alerts.
- `stage-4-lien-gate.md` — one lien guard on both export names, enabling tool, and the ungated contracted-revenue path.
- `stage-5-release-and-basis.md` — payoff → release → one metered settlement, NAV and forced-liquidation basis.
- `findings-and-fixes.md` — resolved items + ranked findings with fixes and regressions.
- `verification.md` — gate matrix, symbol-caller coverage, evidence discipline.

## Scope guardrails honoured

Farmer home life and post-death succession are out of scope. Hired labour/contractors are treated only as capacity inputs. Unrelated tech trees were not audited except where this strategy directly depends on them (automation assets, structures, lender, scoring). No source, test, catalog, config or `lat.md/` file was modified; only this report folder was written.
