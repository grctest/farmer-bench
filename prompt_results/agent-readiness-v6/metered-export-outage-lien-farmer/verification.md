# Verification — metered-export-outage-lien farmer

## Evidence discipline

- **source-verified** — every finding was derived from current `src/farmbench` files and current `lat.md/` docs read in this session (focus: `enterprise-economics.md`, `events-markets.md`, `scoring.md`, `machinery-labor.md`, `finance.md`, `tool-catalog.md`/`tool-plumbing.md`/`tools.md` map, root `README.md` and `CHANGELOG.md`). Symbols were located with `grep`/direct reads; line numbers are current-source leads and are not treated as immutable.
- **committed-artifact** — `catalog/data/events/events.json` probability table and `tools/input-schema-fallbacks.json` arg keys were read as dated committed data. They prove what is committed, not that today's runtime behaves identically.
- **runtime-probed** — **none.** No test command, check chain, CI gate, live model/provider call, or fixed-seed dispatcher probe was run. Per the operator constraint, the optional fixed-seed public-dispatcher probe was **skipped**; runtime behaviour was **not re-probed**. A source-derived wiring gap or contradiction can be proven statically, but no claim that a dispatcher path succeeds is made.
- **historical** — the prompt's "current implementation notes (post-remediation)" labels and the M104/MEX item names were used only as leads. No prior report folder existed in the target path.

Selected run context (recorded before evidence): seed **3**, standard/default ruleset, default opening (fields + machinery; no livestock, energy sites, power seam or pledges), horizon **365 days / 4 phases / 1,460 ticks**. No profitability claim is made; source arithmetic prices the tariff (8 c/kWh), 50% export share and 40% contracted floor but does not prove a profitable season.

## Gate verdicts by stage

| Stage | Exposed | Reachable | Executed | Effective | Observable/recoverable | Settled/durable | Repeatable/economical |
|---|---|---|---|---|---|---|---|
| 1 Meter truth | pass | pass | pass | partial (MEX-02, MEX-03) | pass | pass | pass |
| 2 Outage | pass | pass | pass | pass | pass | pass | pass |
| 3 Critical load | pass | pass | pass | pass (standby notice is supplementary) | pass | pass | pass |
| 4 Lien gate | pass | pass | pass | partial (MEX-04, MEX-05) | partial (MEX-06) | pass | partial (MEX-04) |
| 5 Release and basis | pass | pass | pass | partial (MEX-04) | partial (MEX-06) | pass | pass |

Technical support exists for every stage; the once-key and year-keyed guards prevent double settlement and cross-season carry. **Economic viability was not re-probed** and is not asserted.

## Symbol and caller coverage (source-verified)

| Named symbol from the prompt | Defined at | Live caller(s) found | Status |
|---|---|---|---|
| `diversificationToolEntries` | `tools/registry/diversification.ts:148` | `TOOL_REGISTRY` (`registry.ts:195`) | wired; both export names share one handler |
| `lienSaleGuard` | `engine/lender.ts:844` | `powerExportLienBlock` (`diversification.ts:88`), `structures.ts:230`, `markets.ts:208,764,1006`, `machinery.ts:1489`, `leases.ts:1059`, and others | wired; single authority |
| `powerExportLienBlock` | `tools/registry/diversification.ts:82` | `settlePowerExportTool` L108 (both export names) | wired; enabling tool hardcoded (MEX-05); `'power_export'` id dead (MEX-03) |
| `settlementPowerExport` / `settlePowerExportTool` | `diversification.ts:98` | orders 132.4 / 132.5 | wired |
| `settlePowerExport` | `engine/power-system.ts:632` | `settlePowerExportTool` (`diversification.ts:124`) | wired |
| `powerExportSettlementOnceKey` | `engine/power-system.ts:621` | `settlePowerExport` L672 + ledger once-key L715; NAV filter via cash derivation | wired (resolved guard) |
| `creditPowerExportMeter` | `engine/power-system.ts:524` | `settleEnergyContracts` (`diversified-enterprises.ts:1064`), `creditStandalonePowerSurplus` (L594, advisory-only) | wired but **no grid check** (MEX-02) |
| `creditStandalonePowerSurplus` / `standalonePowerSurplusKwh` | `engine/power-system.ts:589 / 568` | advisory observation only (`authority-map.ts:63`, `operations.ts:1035`, `diversification.ts:550`); no posting caller | no live settlement caller |
| `settleEnergyContracts` | `engine/diversified-enterprises.ts:896` | `settle_energy_contracts` tool (`diversification.ts:280`) | wired; **no lien guard** (MEX-04) |
| `reportGridOutage` | `engine/power-system.ts:246` | `report_grid_outage` tool (`operations.ts:945`), events.ts L1149/1255, `reportStormGridOutage` L472 | wired; cause normalized (resolved M104-01) |
| `reportStormGridOutage` / `stormOutageDays` | `engine/power-system.ts:463 / 446` | `events.ts:1148` | wired |
| `advancePowerNight` | `engine/power-system.ts:361` | `automation.ts:859` (Night) | wired (resolved shared carry) |
| `generatorUsable` | `engine/power-system.ts:137` | `powerAvailable` L238, `derivePowerAvailabilityFactor` L196, `advancePowerNight` L370 | wired; fail-open (MEX-01) |
| `generatorNightFuelLitres` / `generatorBurnForNight` | `engine/power-system.ts:347 / 332` | `advancePowerNight` L373, `derivePowerAvailabilityFactor` L201, `lowGeneratorReserveAlert` L812 | wired; one burn authority |
| `GENERATOR_REGISTRATION_KW` / `_FUEL_L` | `engine/power-system.ts:103-104` | `tools/registry/infrastructure.ts:233-234` | wired (new symbols present) |
| `installGenerator` | `engine/power-system.ts:477` | `automation-assets.ts#buyAutomationAsset` L233 | wired; asset installed on purchase |
| `applyAutomationEffect` generator case | `engine/automation-effects.ts:1035` | `automation.ts:836` | notice-only effect, but real gating via power seam (not a finding) |
| `lienSaleDecision` | `engine/lender.ts:856` | `lienSaleGuard` L848, `lienSaleStatusForLot` L901 | wired; its `enablingTool` discarded by MEX-05 |
| `resolveCollateralValueCents` | `engine/lender.ts:706` | `pledge_collateral` (`finance-credit.ts:830`) | wired; rejects `'power_export'` (MEX-03) |
| `computeNav` / `forcedLiquidationNav` | `engine/scoring.ts:1032 / 1242` | `scoreFarmRun`, `terminalSettlementPayout`, observation | wired; energy site valued once as a structure |
| `applyPowerAvailabilityBucket` | `engine/power-system.ts:217` | `reportGridOutage` L308, `advancePowerNight` L424, `installGenerator` L483, `creditPowerExportMeter` L531, `settlePowerExport` L720 | wired (opt-in only) |

## Checks performed and results

1. **Registration uniqueness** — `grep` for `sell_power_export`, `settle_power_export`, `settle_energy_contracts` across `src/farmbench`: each appears as exactly one registry entry in `diversification.ts`. `TOOL_BY_NAME` throws on duplicates at construction (`registry.ts:908-917`), so no shadow registration.
2. **Provider visibility / availability** — `providerVisibleTools()` (`registry.ts:968`) filters only `placeholder`/`agentSafe`; neither export tool sets them. `availableToolsForState` (L1054) applies `prerequisite`/`available`/domain gates; none declared on these tools. No hidden-state prerequisite found.
3. **Schema admittance** — both export names appear in `tools/input-schema-fallbacks.json` with `action, exportKwh, priceCents, tariffCentsPerKwh`; `TOOL_ARG_KEYS_BY_NAME` merges raw tool data (`input-schema-fallbacks.ts:297-313`). Dispatcher runs `normalizeToolArgKeys` → `validateToolArgs` (`dispatcher.ts:1361-1362`), then the handler discards the price/quantity keys into `ignoredArgs` (`diversification.ts:105-107`). No caller price/quantity reaches the quote.
4. **Shared guard identity** — both export names call one `settlePowerExportTool`; one `powerExportLienBlock`; one `lienSaleGuard`. Aliasing is name-level only (`aliasOf`/`canonicalTool` markers, L109-111), so the two names cannot diverge on settlement or code.
5. **Settlement once discipline** — `postLedgerEntry` refuses a repeated once-key; all export settlement posts use `powerExportSettlementOnceKey(year, creditSequence)`. NAV cash is re-derived from the ledger (`accountBalanceCents`), so no double cash path found in source.
6. **Outage reachability** — `GRID_OUTAGE_EVENT_IDS` includes `power_outage`; catalog probability 0.20 (committed-artifact) and independent background roll 0.25 (`events.ts:94`); `GRID_OUTAGE_DAYS = 3` (L97); `MAX_OUTAGE_DAYS = 30`. Both event-driven and background outages call `reportGridOutage` on a Night tick.
7. **Critical-load continuity** — purchase of the generator asset installs capacity/fuel (`automation-assets.ts:232-239`); Night `powerAvailable` gate (`automation.ts:820`) and `advancePowerNight` fuel burn (`automation.ts:859`) are live; selling the asset clears capacity/fuel/switch (`automation-assets.ts:582-594`).
8. **Guard paths fail safely** — blocked export returns unchanged `state` with a specific code and enabling tool; `release_lien` returns `PAYOFF_REQUIRED`; `pay_off_lien` returns `NOT_PLEDGED`/insufficient-cash codes. No harness-crash path located in the audited helpers.
9. **Cross-outlet gap** — `settle_energy_contracts` handler contains no `lienSaleGuard` call, and `settleEnergyContracts` posts cash and credits the meter unconditionally (MEX-04). This is the only High finding; it is a static wiring gap, not a runtime observation.
10. **Year boundaries** — once keys include `yearIndex`; the outage notice id includes year/day; `ENERGY_SETTLEMENT_DAYS = 365` is within the horizon. A second season re-settles without carrying payment forward.

## Scope guardrails confirmation

- Farmer home life and post-death succession: not audited.
- Unrelated tech trees: not audited except where this strategy directly depends on them (automation assets, structures, lender, scoring NAV, events).
- Hired labour/contractors: treated only as capacity inputs; no management-simulation audit.
- No source, test, catalog, config or `lat.md/` file was modified. Only files under `prompt_results/agent-readiness-v6/metered-export-outage-lien-farmer/` were written.

## What this verification cannot establish

- That a fixed-seed 365-day dispatcher run reaches terminal state: **not re-probed** (probe skipped per operator constraint).
- That the strategy is profitable on seed 3 (or any seed): no runtime or economic measurement.
- That committed reference artifacts reflect today's engine: they are dated evidence only; no `reference:check` or artifact regeneration was run.

## Reproducibility of this audit

All findings are reproducible by reading the exact symbols listed above in the current tree. Each stage doc carries an evidence matrix with the public tool/schema, registration predicate, handler, mutation, Night caller, persisted state/invariant, observation, ledger/NAV and exact source symbol. Severity ranking, exact fixes, and positive/negative regression scenarios are in `findings-and-fixes.md`; the "Resolved since prior audit" subsection there records the cross-lens and M104 fixes that were re-verified and deliberately not re-reported as open.
