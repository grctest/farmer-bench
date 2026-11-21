# Findings and fixes — Preventive herd-health farmer (v3)

All findings derived from current source and seed-1 public-dispatcher probes. No v1/v2 folder exists for this scenario; related v3 folders (cow, food-safety-traceability, resilient-power-automation) were skimmed for context only and no finding was copied. "Verified" means observed in a seed-1 probe through `createRun` -> `createSession` -> `invokeTool` with state inspected from `session.run.state`.

## Severity-ranked findings

### PHH-1 — Same-day repeat of one diagnostic kind crashes the tick (Critical, NEW)

**Where:** `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic:202-209` (notice id built without dedup); `src/farmbench/engine/state/invariants.ts:842-844` (`assertUnique`).

**Evidence (verified):** Two `run_herd_diagnostic {herdId:'H-001',kind:'vaccinate'}` calls on day 1 produced `["NOTICE-HEALTH-H-001-0-1-vaccinate","NOTICE-HEALTH-H-001-0-1-vaccinate"]`; the following `end_phase` threw `TypeError: state contains duplicate notice IDs`. A general dedup helper exists (`src/farmbench/core/ids.ts#uniqueNoticeId`) and is used elsewhere, but not here. A prevention agent re-checking a result aborts the season.

**Fix:** Wrap the base id with `uniqueNoticeId(\`NOTICE-HEALTH-...\`, state.notices)` at `herd-health-programme.ts:203`. Add a dispatcher regression test: run the same diagnostic twice in one day, then advance a phase without throwing. Cite from `lat.md/livestock-systems.md#Preventive herd health`.

### PHH-2 — Diagnostic results are inert; scheduled care changes nothing downstream (High, NEW)

**Where:** `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic:167-179` (writes `task.result`); `src/farmbench/engine/state/herd-state.ts:221` (`healthProgramme` seam). Repo-wide search shows the only readers are the health-programme module, `src/farmbench/tools/registry/herd-health.ts:108-110`, and `src/farmbench/engine/state/invariants-extra.ts:414`.

**Evidence (source-verified + probe):** `preg_check`, `lameness_score`, `fec` and `scc` results are recorded and shown in `get_herd_health_status`, but no Night pass, disease system, welfare score, milk grade, breeding resolver or sale gate reads them. The FEC result never feeds drench (PHH-7); SCC never feeds `src/farmbench/engine/dairy-operations.ts#milkSccDiscountFactor`; lameness never feeds foot care or disease. The agent pays 800-1,800 cents per task for a number with no effect.

**Fix:** Wire each result into its domain (FEC -> `runDrenchDecision`; SCC -> milk component/health; lameness -> lameness pressure/foot-care duty; preg check -> `advanceGestation` confirmation). At minimum emit a graded `HEALTH_RESULT_ABNORMAL` alert naming the enabling tool. Add a paired-seed test showing a herd with clean vs abnormal results diverges in health/NAV. Cite from `lat.md/livestock-systems.md#Preventive herd health`.

### PHH-3 — Health-programme vaccination bypasses the vaccine cold chain (High, NEW)

**Where:** `src/farmbench/engine/herd-health-programme.ts:181-183` (direct `vaccinateHerd`, no efficacy); contrast `src/farmbench/tools/registry/animal-care.ts:256-282` (`vaccineEfficacy` roll).

**Evidence (verified):** After `report_grid_outage(days=6)` and three nights, `manage_herd_work status` showed `fridgeTempC:16, fridgeExcursions:2, vaccineEfficacy:0.8`; a following `run_herd_diagnostic {kind:'vaccinate'}` still added a vaccination record (count `0 -> 1`). The cold-chain-aware `husbandry_task vaccinate` path would have rolled `coldChainRoll < 0.8`. The two routes to the same state disagree.

**Fix:** In `runHealthDiagnostic`, for `kind === 'vaccinate'`, roll `vaccineEfficacy(state)` on a seed-addressed stream and call `vaccinateHerd` only when effective; return `vaccineEfficacy`/`vaccineEffective` in `data` (matching `animal-care.ts:458-463`). Add a test that a degraded fridge suppresses or discounts a programme vaccination. Cite from `lat.md/livestock-systems.md#Herd-work days`.

### PHH-5 — Programme coverage is cosmetic (Medium, NEW)

**Where:** `src/farmbench/engine/herd-health-programme.ts#healthProgrammeCoverage:295-306`; sole consumer `src/farmbench/tools/registry/herd-health.ts:110`.

**Evidence (source-verified + probe):** `coveragePct` is read only by the read-only status tool. `advanceHerdDisease` uses raw `herd.vaccinations.length` (`src/farmbench/engine/livestock-disease.ts:56-57`), not programme coverage; sale gates use treatments/quarantine (`livestock-health.ts#checkLivestockSaleAllowed`, `livestock-disease.ts#herdQuarantined`). No programme exists reports a misleading `coveragePct:100` (`:305`).

**Fix:** Feed coverage into the Night disease multiplier and a bounded welfare/NAV premium; return `0`/`null` when no tasks exist; require a non-abnormal result before a task counts. Add a paired-seed test with lower realized disease cost for a fully covered herd. Cite from `lat.md/livestock-systems.md#Preventive herd health`.

### PHH-6 — Intervals are not enforced; coverage can be maxed on day 1 (Medium, NEW)

**Where:** `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic:131-224` (no due check), `#taskIsDue:234-257`, `#vaccinateHerd:89-107` (5-record cap).

**Evidence (verified):** Four same-day `run_herd_diagnostic vaccinate` calls all returned `OK` and produced `vaccinations.length = 4`, i.e. `vaccinationCoverage = 1` -> zero annual disease risk for 10,000 cents, while bypassing the published 365-day interval. The same repetition triggers PHH-1.

**Fix:** Reject with `TASK_NOT_DUE` unless `taskIsDue(...)` is true, or charge an early re-dose that does not add a second vaccination record inside `intervalDays`. Add a dispatcher test asserting the second same-day call is rejected and no duplicate notice is emitted.

### PHH-4 — Skill floors do not bind by default (Medium, NEW)

**Where:** `src/farmbench/tools/registry/herd-health.ts:67` (`numberArg(input,'operatorSkill',1)`); `src/farmbench/engine/herd-health-programme.ts:146-148` (floor check).

**Evidence (verified):** `run_herd_diagnostic preg_check` with no `operatorSkill` succeeded; passing `0.1` for `lameness_score` (floor 0.6) returned `SKILL_TOO_LOW`. Since every published floor is <= 0.6, the default 1 always passes; no rational agent supplies a lower value.

**Fix:** Derive the skill from state (owner or assigned worker) in the handler and reject/clamp caller overrides; surface the true value through `get_owner_status`/worker reads. Cite from `lat.md/livestock-systems.md#Preventive herd health` ("skill-gated decisions").

### PHH-7 — FEC result disconnected from drench decision (Medium, NEW)

**Where:** `src/farmbench/engine/herd-work.ts#runDrenchDecision:229-301` takes `fecEpg`/`daysSinceFec` from tool args (`src/farmbench/tools/registry/herd-work.ts:89-109`, defaults `0`/`99`); the `fec` diagnostic result lives only on `herd.healthProgramme.tasks[].result`.

**Evidence (source-verified):** The `fec` task result (probe: 0.18) is never read by `drenchEfficacy`; `drenchEfficacy` receives whatever the caller types. A prevention-first agent cannot act on its own FEC result without manually re-entering it.

**Fix:** In the `drench` action, look up the latest completed `fec` task on the herd, pass its `result` as `fecEpg` and derive `daysSinceFec` from `lastDoneDay`; keep caller values only as explicit overrides. Add a test that a scheduled FEC result flows into drench resistance/efficacy.

### PHH-8 — Cold-chain seam only exists after booking herd work; no dedicated fridge tool (Low, NEW)

**Where:** `src/farmbench/engine/herd-work.ts#advanceHerdWorkNight:333` (early return when seam absent), `#herdWorkFor:71-80` (synthetic cold fridge on reads); `src/farmbench/tools/registry/herd-work.ts:45-66` (only seam creator).

**Evidence (verified):** `manage_herd_work status` on a fresh farm showed `{fridgeTempC:4,fridgeExcursions:0,vaccineEfficacy:1}` with no seam; booking a hoof-trim session materialized it, after which a grid outage warmed it to 16 C. A pure health-programme farmer never creates the seam, so the fridge never warms.

**Fix:** Add `manage_cold_chain` (install/check/refuel) or make the fridge an always-present seam; name `get_power_status` and `buy_automation` as recovery enabling tools. Cite from `lat.md/livestock-systems.md#Herd-work days`.

### PHH-11 — Programme care never stamps the care ledger (Low, NEW)

**Where:** `src/farmbench/engine/herd-health-programme.ts#scheduleHealthProgramme/#runHealthDiagnostic` never call `recordCareTask`; contrast `src/farmbench/tools/registry/animal-care.ts:251` and `care.ts#CARE_TASK_SPECS` where `vaccinate`/`vet` carry `dutyId:'health-withdrawal'`.

**Evidence (source-verified):** A programme `vaccinate` (2,500c) does not update `lastVetDay`, does not satisfy the `health-withdrawal` lifecycle duty and does not change `careStatus`/neglect/welfare; `husbandry_task vaccinate` (5,000c) does all three. The cheaper, advertised health path is invisible to care.

**Fix:** Call `recordCareTask(state, herdId, 'vaccinate')` (or a dedicated `health_check` care task) on a successful programme diagnostic, and add a duty mapping for diagnostics in `careDutyCoverage`. Cite from `lat.md/community-welfare.md#Animal care`.

### PHH-13 — Vaccination expiry fields are never checked (Low, NEW)

**Where:** `src/farmbench/engine/livestock-disease.ts#vaccinateHerd:94-102` writes `expiresDay`/`expiresYearIndex`; `#advanceHerdDisease:56-57` counts all records.

**Evidence (source-verified):** No consumer filters on expiry, so vaccination protection persists beyond its stated one-year life in multi-year runs. Harmless within a single 365-day season.

**Fix:** Filter to unexpired records by absolute day in `advanceHerdDisease`; add a pure-function test across a year boundary.

### PHH-9 — Bare status call targets the first herd (Low, NEW)

**Where:** `src/farmbench/tools/registry/herd-health.ts:93,98-101`.

**Evidence (verified):** `get_herd_health_status {}` on seed 1 returned `herdId:"H-001"` (the opening layer flock), not an error or an all-herd view; the description does not state the default.

**Fix:** Document the default, or return all herds with per-herd `coveragePct` and make `herdId` an optional filter. Cite from `lat.md/livestock.md#Herds`.

### PHH-10 — Health tools absent from the text-only prompt cheat-sheet (Low, NEW)

**Where:** `src/farmbench/providers/prompt.ts#CORE_TOOL_ARGUMENTS:102-141` lists `manage_livestock` but not the four health tools.

**Evidence (source-verified):** Native fallback schemas in `src/farmbench/tools/input-schema-fallbacks.json` already expose `kind`/`task`/`operatorSkill`/`herdId` for `schedule_health_programme`, `run_herd_diagnostic`, `get_herd_health_status` and `manage_herd_work`, so tool-native callers are fine; text-only callers lose a convenience.

**Fix:** Add `schedule_health_programme: ['herdId','kind']`, `run_herd_diagnostic: ['herdId','kind','operatorSkill']`, `get_herd_health_status: ['herdId']`, `manage_herd_work: ['action','herdId','kind','sessionId']` to `CORE_TOOL_ARGUMENTS`.

### PHH-12 — No profitability floor; prevention has no priced payoff (Medium, still-open)

**Where:** `docs/reference/scripted-year-baseline.json` (seed 1 profit -5,634,594 cents; seeds 2/3 -5,100,325/-4,928,778); `README.md` benchmark caveat; `lat.md/agent-readiness.md#Final remediation pass`.

**Evidence (published + brief context):** Every reference seed ends `completed` but ~$49-56k in the red. Diagnostic costs are cash debits with no downstream effect (PHH-2) and coverage earns no premium (PHH-5), so the prevention-first edge cannot produce a profit advantage. Requires external economic data or a product decision; not locally patchable with arbitrary constants.

**Fix:** Calibrate fixed costs/yields and add a profitability floor plus a `scripted_herd_health_year` driver publishing per-seed NAV for the five-task programme; record the resolution in `lat.md/agent-readiness.md`. Until then state plainly that no fixed-seed strategy is profitable.

## Verified working / post-v2 fixes intact (FIX-1)

- **Exposure and gating:** all four health tools are registered and livestock-gated (`src/farmbench/tools/registry.ts:458-487`), with per-tool `available`/`prerequisite` (`src/farmbench/tools/registry/herd-health.ts:28,58,94`). `listTools()` on seed 1 confirmed presence.
- **Scheduling settlement:** `scheduleHealthProgramme` commits bounded records and reschedules by kind (`src/farmbench/engine/herd-health-programme.ts:94-122`); `MAX_HEALTH_TASKS_PER_HERD = 12` validated (`src/farmbench/engine/state/invariants-extra.ts:414`).
- **Diagnostic settlement:** vet debit/cash credit posts and cash is re-derived from the ledger (`:185-221`, probe 800c for `scc`); results are seed-addressed on `health.treatment` (`:155-166`).
- **Schema fallbacks:** provider-native schemas expose real handler args (`src/farmbench/tools/input-schema-fallbacks.json`; `src/farmbench/tools/input-schema-fallbacks.ts:24-30,148-155`).
- **Owner-only night passes:** `advanceHerdWorkNight` runs in both labour branches (`src/farmbench/engine/labor-system.ts:585-595,926-928`).
- **Notice dedup generally:** `src/farmbench/core/ids.ts#uniqueNoticeId` exists and is used across the codebase; the health-programme call site (PHH-1) is the remaining gap.
- **Fridge power dependence:** `report_grid_outage` + night passes warm the fridge and reduce efficacy (probe 4->16 C, efficacy 1->0.8) via `src/farmbench/engine/herd-work.ts:304-342` and `src/farmbench/engine/power-system.ts:29-89`.
- **Cold-chain-aware vaccination route:** `manage_livestock action=vaccinate` correctly consults `vaccineEfficacy` (`src/farmbench/tools/registry/animal-care.ts:256-282`).

## Carried context from related v3 audits (not copied)

- `agent-readiness-v3/cow-farmer` recorded `get_herd_health_status` defaulting to herd 1 (its L4) — re-derived here as PHH-9 from current code and a fresh seed-1 probe.
- `agent-readiness-v3/resilient-power-automation-farmer` verified power/automation reachability; this audit re-verified only the fridge-relevant subset (power seam, outage tool, owner-only night passes).
- `agent-readiness-v3/food-safety-traceability-farmer` noted notice dedup and withdrawal gates; this audit independently verified the health-programme notice gap and that programme coverage does not touch sale gates.
