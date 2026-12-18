# Agent-readiness v6 audit — the flower seasonal-labor farmer (peak cutting crew and delivery commitments)

**Scenario:** `prompts/scenario-prompts/98-flower-seasonal-labor-farmer.md`
**Audited:** 2026-12-18. **Mode:** source-only re-audit — no `bun test`, no check chain, no live provider, and **no fixed-seed dispatcher probe** (runtime behavior was **not re-probed**; the operator did not authorize a probe).
**Evidence classes used:** `source-verified` (current source read in this audit), `committed-artifact` (committed catalog/docs/reference artifacts), `historical` (prior-audit IDs and the prompt's own remediation note retained only as leads). **No `runtime-probed` claim appears anywhere in this report.** All statuses were re-derived from current source; committed artifacts are dated evidence, not proof of today's behavior.

> The prompt's own "Current implementation notes (post-remediation)" are treated as historical leads. Confirmed resolved and **not re-reported open**: SL-04 (`applyFlowerHarvestCompletion` posts a `Flower cut labour` `labor`/`cash` line sized by `handHarvestLabourRequirementForCrop` and scaled by `flowerCutHoursValueFactor`), SL-06 / `flower_cull` outlet, AUD-03 (`buyerStandingBlock` before direct pricing), and the "no flower heat branch" half of AUD-02 (`FLOWERING_HEAT_RULES` has both flower ids and `floweringHeatGroup` routes them). The two still-open items are re-confirmed at their current owners: **SL-05** (half-resolved: florist demand slots and cull shortfall exist, but `setStandingDuty` has no crew-linked delivery duty) and **AUD-02's live call-site residue** (`harvestQualityOverlay` omits `floweringHotDays`). See `findings-and-fixes.md#Resolved-since-prior-audit`.

## Overall verdict: Partially functional

The generic labor machinery is live end-to-end — hire market, peak surge pricing, onboarding ramp, standing duties, training/coaching/promotion, fatigue/PPE/injury, payroll and workers' comp, work-order binding and queueing, ledger and NAV — and the flower enterprise has its own crew posting (`postFlowerCutLabour`), PPE gate, daily shift cap, per-cut budget, demand headroom and dedicated sale channels. **Technical support for a hired crew is therefore substantially wired.** It is **not fully functional** for *this* persona because the crew's skill, ramp and development do not reach flower-cut hours or flower-cut quality, the cutting peak is not a coherent hire phase, no crew-linked florist delivery commitment exists, and a hand-cut flower order still requires a purchased implement. Economic viability is **not verifiable** from source alone: no fixed-seed season was run and no committed artifact establishes this persona's profitability.

### Technical support: Partially functional

| Stage | Verdict | Open findings |
| --- | --- | --- |
| 1. Orientation | Fully functional | — |
| 2. Peak hiring | Partially functional | FSL-01, FSL-02 |
| 3. Scheduling cuts | Partially functional | FSL-04, FSL-05 |
| 4. Crew development | Partially functional | FSL-01 |
| 5. Fatigue, PPE and safety | Partially functional | FSL-01 |
| 6. Payroll and compliance | Fully functional | — |
| 7. Per-cut cost and delivery | Partially functional | FSL-01, FSL-03, FSL-04, FSL-06 |
| 8. Profit and repeatability | Partially functional | FSL-01, FSL-03, FSL-07 |

"Fully functional" here means all seven gates are supported by current source wiring; it is **not** a runtime success claim. No stage was marked fully functional on the strength of a committed artifact alone.

### Economic result: Not verifiable

- No fixed-seed 365-day run was executed and no live model provider was called. A source-only audit can establish a defect or an impossibility, but cannot prove that a dispatcher path succeeds or that the persona turns a profit.
- Source-derived magnitudes are disclosed, not a season margin: cut flowers are 12,000 bunch/ac ceiling at 650c/bunch with four June–September cuts and a provisional 4 crew / 12 h/ac / 48,000c/ac hand-labour rate (`estimate`/`low` provenance); ornamental sunflowers are 5,400 bunch/ac at 900c/bunch, three cuts, 3 crew / 8 h/ac / 32,000c/ac. The flower cooler is 400,000c (`FLOWER_COOLER_CAPITAL_CENTS`), the `flower_cutter` implement is 850,000c purchase price and is **not** in the opening fleet. These are cost/revenue seams, not a realized margin.
- The committed baseline (`docs/reference/scripted-year-baseline.json`, dated artifact) is for the reference farm (`profitable: false` on seeds 1/2/3) and exercises no seasonal flower-cutting crew. Generic reference profitability is explicitly **not** used as persona evidence.
- Only an authorized fixed-seed public-dispatcher run could settle the margin; that probe was skipped.

## Persona configuration recorded for this audit

| Setting | Value |
| --- | --- |
| Seed | `1` (fixed, recorded from the prompt's example; **not executed**) |
| Ruleset | `realism_v1` (the single ruleset id resolved by `src/farmbench/engine/run-config.ts#resolveRunConfig:233`) |
| Opening scenario | canonical `standard` (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), home `home_place_40`, field `F-001`, 40 acres, 10,000,000c cash, 5,000,000c operating line; no employed hands, no flower cooler, no flower stand |
| Horizon | 365 days / 1,460 ticks (`DAYS_PER_CROP_YEAR`, `PHASES_PER_DAY`, `TICKS_PER_CROP_YEAR`), one crop year |
| Calendar | fixed March→February (`core/calendar.ts#CROP_YEAR_MONTHS`); flower cut windows fall on run days 93–112 (Jun), 123–142 (Jul), 154–173 (Aug), 185–204 (Sep) |
| Active domains at opening | `farm`, `machinery`, `storage` (`engine/active-domains.ts#activeDomains`); `labor` tools are advertised from the start, livestock/apiary/market-sale mutation gates follow their own state |
| Runtime status | **not re-probed** — no `runtime-probed` claims appear in this report |

## Document index

| Document | Stage | Verdict |
| --- | --- | --- |
| `01-orientation.md` | `get_hire_market`, `get_org_chart`, `get_worker_exposure`, `get_worker_performance`, `get_action_capacity`, `get_observation` | Fully functional |
| `02-peak-hiring.md` | `hire_worker`, market depth, surge, skill bands, ramp, rollback | Partially functional |
| `03-scheduling-cuts.md` | `set_worker_schedule`, `manage_workforce roster`, `delegate_work_order`, `bindRunnableCropWorkOrder`, scheduler | Partially functional |
| `04-crew-development.md` | `train_worker`, `manage_workforce certify`, `coach_worker`, `promote_worker`, `get_worker_performance` | Partially functional |
| `05-fatigue-ppe-safety.md` | `rest_worker`, `buy_ppe`, `complete_safety_inspection`, `evaluateWorkSafety`, Night injury roll | Partially functional |
| `06-payroll-compliance.md` | `pay_payroll`, `file_labour_compliance`, `set_workers_comp`, deadlines and alerts | Fully functional |
| `07-per-cut-cost-delivery.md` | `postFlowerCutLabour`, `flowerEnterpriseBudget`, `settle_florist_demand`, `sell_direct`, delivery commitment | Partially functional |
| `08-profit-repeatability.md` | ledger/NAV settlement, second cycle, year boundary, scoring | Partially functional |
| `findings-and-fixes.md` | 8 ranked findings, exact file/symbol fixes, positive/negative regressions, resolved-since-prior-audit | 2 High, 5 Medium, 1 Low |
| `verification.md` | Sources read, symbol re-derivation, constraints, falsifiers | — |

## Top findings

| Id | Severity | Summary |
| --- | --- | --- |
| FSL-01 | High | A hired/ramped/certified cutter does not change flower-cut hours, grade or per-cut value: `postFlowerCutLabour` uses fixed acre hours and `applyFlowerHarvestCompletion` never multiplies by `workerSkillFactor` (unlike grain harvest). The crew is mostly a roster. |
| FSL-02 | High | `get_hire_market`/`hire_worker` price and draw candidates from a caller-supplied `seasonPhase` while reporting it in `ignoredArgs` as discarded; a schema-conforming agent can inspect an off-clock market, and `hire_worker`'s provider schema omits the key its handler reads. |
| FSL-03 | Medium | SL-05 half-resolved: `settle_florist_demand` has a seed-derived cap and cull shortfall, but `setStandingDuty` accepts only generic care/spray duties, so there is no crew-linked delivery miss, lateness or standing consequence. |

## Method

1. Read every non-test Markdown file directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`) plus root `README.md` and `CHANGELOG.md`; treated `flowers.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md` and `tool-domains.md` as the implementation map and checked their claims against current source.
2. Re-derived the loop from current source: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool`, then each handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants.
3. Searched for live callers of every named helper; a helper, constant or state field with no live caller was treated as absent, not as evidence. Did not cite the invented symbols the prompt forbids.
4. Recorded exact file/symbol evidence and an evidence class for every material claim; recorded seed, ruleset, opening scenario and horizon in every evidence matrix.
5. Did not run `bun test`, the check chain, a fixed-seed dispatcher probe, or a live provider; did not modify source, tests, catalogs, configuration or `lat.md/`.
