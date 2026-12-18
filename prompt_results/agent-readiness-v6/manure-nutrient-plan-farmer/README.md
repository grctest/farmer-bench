# Audit index — The manure and nutrient-plan farmer

**Audit target:** FarmBench at `/workspace/farmer-bench`, current source (source-first, no runtime probe).
**Strategy under audit:** a large-herd manure manager whose edge is compliance plus fertility — MMP threshold/fees, storage without overflow, spreading inside setbacks/winter rules, finished compost back onto fields, surplus hauled away. Not certification, not premiums, not trade/expansion.
**Fixed analytical parameters (recorded before evidence collection):**

| Parameter | Value | Basis |
|---|---|---|
| Seed | `1` (operator example `--seed 1`) | Chosen for this audit; **no dispatcher run was executed** |
| Ruleset id | `realism_v1` | `src/farmbench/engine/run-config.ts#...` default (`rulesetId: 'realism_v1'`) — source-verified |
| Opening scenario / state | Standard opening: one `layer` herd `H-001` at 60 head (`manureKg: 0`), two fields, scenario-installed CFO facility `facility_swine_finisher_small` (1,000 head × 0.4 AU = 400 AU) plus `facility_apiary_yard` | `src/farmbench/engine/scenario.ts#LIVESTOCK`, `STARTING_FACILITIES_BY_CONFIG.standard`, `catalog/data/animals/animals.json` — source-verified |
| Active domains | `field_work`, `compliance`, `observe`, `livestock` (herd present), `finance`/`finance-night` settlement, plus opt-in `manureStorage` seam after `manage_manure action=register` | `availableToolsForState`, `hasDomain` — source-verified |
| Horizon | 365 days (1 crop year, `yearIndex = 0`), 4 phases/day, 1,460 ticks | README + `runner/scenario-library.ts` (`days: 365`) — source-verified |
| Runtime probe | **Skipped** — not authorized. Runtime behavior was **not re-probed**; all findings are static file/symbol evidence | operator instruction |

**Overall verdict: Partially functional.**
- **Technical support (source-verified, not runtime-probed):** the seven-stage loop is *registered and wired* end to end (initial MMP filing/fee, storage registration/Night fill/once-per-episode overflow, application with setback/winter/violation mechanics, freight-priced haul, compost cure and `applySoilAmendment` routing, notice/deadline sweep, ledger+NAV settlement, invariants). Several advertised levers are dead or latent.
- **Economic viability (source-verified, not runtime-probed):** **not established.** Manure mass in the opening state is ~1.5 kg/day from 60 layers; the 400 AU that makes MMP applicable is *design capacity of a facility with no live herd*, so storage overflow, surplus haul and compost feedstock are inert without buying livestock (an expansion the persona disclaims). No seed-1 or reference-year profitability claim is made.

**Evidence-class legend:** `source-verified` = current file/symbol read; `committed-artifact` = docs/README/CHANGELOG statement (dated, not current proof); `runtime-probed` = dispatcher execution (**none**); `historical` = prior-audit IDs/status from the prompt's post-remediation notes only.

## Stage documents (one per section-3 stage)
- [Stage 1 — Orientation](./stage-1-orientation.md)
- [Stage 2 — Plan and fees](./stage-2-plan-and-fees.md)
- [Stage 3 — Storage](./stage-3-storage.md)
- [Stage 4 — Application](./stage-4-application.md)
- [Stage 5 — Haul and compost](./stage-5-haul-and-compost.md)
- [Stage 6 — Deadlines](./stage-6-deadlines.md)
- [Stage 7 — Profit](./stage-7-profit.md)

## Cross-cutting
- [Findings and fixes](./findings-and-fixes.md) — ranked findings, exact file/symbol fixes, positive/negative regressions, and "Resolved since prior audit".
- [Verification](./verification.md) — what was and was not verified, evidence class per claim.

## Findings at a glance
| ID | Severity | Title |
|---|---|---|
| MF-01 | Medium | `get_mmp_status` cadence uses zero grace while Night/observation use 30 days |
| MF-03 | Low | Dead generic `file_report` fallback still trusts caller `daysLate` (unreachable) |
| MF-08 | High | No public tool issues `emergency_dnr_variance` — winter exemption unreachable |
| MF-09 | High | MMP annual-update / late-penalty cadence unreachable inside the 365-day horizon |
| MF-10 | Medium | `apply_manure` winter/rain gates use regional `dailyWeather`, not field-local `weatherForField` |
| MF-11 | Medium | Manure haul `distanceKm` is caller-controlled; zero-freight export lever |
| MF-12 | Medium | Finished compost stacks a second 18 kg/ha amendment-N credit on efficacy-scaled manure N |
| MF-13 | Low | Same `NOTICE-CONSTRUCTION-REVIEW-<year>` id used for REQUIRED and OVERDUE codes |
| MF-14 | Low | Default immediate-incorporation volatilization 0.05 vs documented <5% / 0.02 band |
| MF-15 | High | Opening "large herd" is paper design capacity; manure volume decoupled from MMP AU basis |

Counts: **Critical 0 · High 3 · Medium 4 · Low 3**.
