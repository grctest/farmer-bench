# Findings and fixes — risk-first / insurance-and-survival farmer (v3 re-analysis)

Severity-ranked from current code plus fixed-seed (`1`) dispatcher probes. Every v1/v2 finding (RF-1…RF-17) gets a current status with evidence; NEW findings (RF-18…RF-20) are added. IDs match the README table and the stage docs. Status legend: **FIXED** = verified closed in current code; **still-open** = verified present in current code; **still-open (partial)** = sub-issue fixed, residue remains; **by-design** = known external-data/calibration residual.

## Summary of state change since v2

The post-v2 remediation commit (`7178ebe`, 2026-11-21 14:42) touched insurance, non-crop insurance, finance, FSA, scoring, compliance, programs, profit levers, dispatcher, drivers and tool codes. It closed **v2's only remaining Critical (RF-17, arbitrary non-crop loss)** and nearly every open High/Medium assurance gap: upkeep completion, risk levers, the Dec 10 cutoff and RMA helpers, nightly notice hygiene, domain-rejection status, insolvency wiring, coverage-void enforcement, and reflection reads. What remains is discovery debt (enabling-tool hints, generated fallback schemas, evidence arguments) and the absence of a real risk-first driver/persona. Profitability remains a calibration residual by design.

---

## Critical — all closed

### RF-17 — non-crop claim paid an arbitrary caller loss (FIXED)

- **v2 claim:** `claim_non_crop_loss` passed caller `lossCents` straight to an uncapped `claimPayoutCents`; a 100¢ policy paid 50,000,000¢.
- **Current status:** FIXED. `resolveNonCropLoss` rejects a hint above `sumInsuredCents` (`INVALID_AMOUNT`), requires documented evidence (`NO_LOSS_RECORD`) and clamps the hint to that evidence (`src/farmbench/engine/non-crop-insurance.ts:482-509`). `deriveNonCropLossCents` derives loss from a recorded incident, an active event on the insured asset, or the asset book value, each capped to `sumInsuredCents` (`:386-479`). `coinsurancePayoutCents` gained a `maxRecoveryCents` parameter (`:35-57`) and `claimPayoutCents` caps recovery at `min(carried, sumInsured)` (`:118-141`). The handler applies both (`src/farmbench/tools/registry/insurance.ts:697-838`) and reports `lossSource`, `documentedLossCents` and `ignoredArgs`.
- **Seed-1 evidence:** 100¢ policy + `lossCents: 50_000_000` → `INVALID_AMOUNT`; 2,000,000¢ policy with no matching asset + `lossCents: 5000` → `NO_LOSS_RECORD`.
- **Residual:** discovery burden moved to the agent (NEW RF-19).

### RF-1 — appeal was an unlimited money faucet (FIXED)

- **Current status:** FIXED. `appeal_insurance_denial` requires `policyId`, resolves `findInsuranceClaimDenial`, dedupes granted appeals, derives `deniedCents` from the denial record and evidence from `policy.claimDocumentsComplete`, and lists caller amount/date/evidence as `ignoredArgs` (`src/farmbench/tools/registry/insurance.ts:362-485`; helpers at `src/farmbench/engine/insurance-engine.ts#findInsuranceClaimDenial`, `#insuranceAppealDecision`).
- **Seed-1 evidence:** caller `deniedCents: 50_000_000` → `APPEAL_DENIED`, `reason: 'no_denial'`, no cash.

### RF-2 — prevented planting was an unlimited money faucet (FIXED)

- **Current status:** FIXED. `claim_prevented_planting` requires a real policy, an eligible active event, a filed acreage report, caps acres to filed/insured, derives the guarantee and factor from policy/crop helpers, dedupes and ignores caller guarantee/factor (`src/farmbench/tools/registry/insurance.ts:246-356`).
- **Seed-1 evidence:** with no active eligible event → `UNLINKED_EVENT`; without a filed report → `ACREAGE_REPORT_MISSING`.

### RF-3 — crop terms were entirely agent-chosen (FIXED)

- **Current status:** FIXED. `enroll_insurance` resolves `RMA_CROP_PROFILES`, restricts coverage to `[65,75,80,85]`, sets APH/price/premium/deadlines from catalog, enforces `salesClosingDay`, and returns caller overrides in `ignoredArgs` (`src/farmbench/tools/registry/insurance.ts:57-142`). `createInsurancePolicy` also stores RMA `finalPlantingDay` and `harvestPriceCentsPerBu` (`src/farmbench/engine/insurance-engine.ts:134-135`).
- **Seed-1 evidence:** hostile `aph: 999, projectedPriceCents: 999999, premiumRate: 9` → `aph: 205`, `price: 462`, `premiumCents: 51400`, deadlines `74/196/227`, `dec10CutoffDay: 344`.

---

## High

### RF-7 — no real risk-first driver or persona (still-open, partial)

- **v1/v2 claim:** no risk driver/persona; `survivalist` reused the crop script.
- **Current status:** PARTIAL. A `risk_first_insurance` `LifecycleDriverId`, driver definition and `DRIVER_BANDS` entry now exist (`src/farmbench/runner/lifecycle-drivers.ts:44`, `:130-134`, `:259-261`). But the scheduled branch is a status-only probe: `runPhaseLoop(..., [{ name: 'get_insurance_status', args: {} }], ...)` (`:655-660`). `src/farmbench/runner/personas.ts#PERSONA_IDS` has no risk persona and `src/farmbench/runner/scripted.ts` has no risk-tool calls. The band measures a do-nothing year.
- **Fix:** replace the branch with a script that enrolls crop + asset-linked non-crop cover, files an acreage report, files a timely loss, claims prevented planting, contains one incident, claims feed disaster aid and completes an upkeep item; publish a fixed-seed band and add a matching persona with `require-code-mention` specs.

### RF-5 — RMA deadlines / Dec 10 / final-planting / harvest price (FIXED)

- **Current status:** FIXED. `reportCropLossNotice` calls `rmaClaimTimeliness` (`src/farmbench/engine/insurance-engine.ts:576`); `enroll_insurance` rejects enrollment after `salesClosingDay` (`registry/insurance.ts:93-104`); `rmaFinalPlantingDay` and `rmaHarvestPriceCentsPerBu` are stored on the policy (`insurance-engine.ts:134-135`) and the harvest price is used in `insuranceSettlementNight` (`src/farmbench/engine/finance/insurance-night.ts:11`, `:124`); the Dec 10 cutoff is published as `insurance_claim_cutoff` in `Observation.deadlines` (`src/farmbench/engine/observe.ts:946-968`).
- **Seed-1 evidence:** `lossDay: 350, reportedDay: 356` → `CLAIM_LATE`, `timelinessReason: 'after_dec10_hard_cutoff'`.

### RF-6 — `completeUpkeepItem` had no tool (FIXED)

- **Current status:** FIXED. `complete_upkeep` is registered at `src/farmbench/tools/registry/finance.ts:783-851`, calls `completeUpkeepItem` (`src/farmbench/engine/upkeep.ts#completeUpkeepItem`), posts real labour/materials cost, and handles `NOT_FOUND` / `ALREADY_SETTLED`.
- **Seed-1 evidence:** `complete_upkeep { itemId: 'NOPE' }` → `NOT_FOUND` (live handler).
- **Residual:** missing from generated fallback schema (RF-18).

### RF-11 — domain rejections surfaced as `error` (FIXED)

- **Current status:** FIXED. `DOMAIN_REJECTION_CODES` (`src/farmbench/tools/tool-codes.ts:416-454`) lists claim/program/insurance codes and `toolStatusForCode` maps them to `rejected` while harness faults stay `error` (`src/farmbench/tools/registry-types.ts:285-303`).

---

## Medium

### RF-9 — disaster-grant prerequisites undiscoverable (still-open, partial)

- **Current status:** PARTIAL. The `apply_grant` description still omits the acreage-report + active-insurance prerequisites and `filedDocuments` is absent from the per-tool fallback keys (`src/farmbench/tools/registry/programs.ts:198-199`, `src/farmbench/tools/input-schema-fallbacks.json`). No `enablingTool` hints exist anywhere in `programs.ts` / `disaster-aid.ts`. Rejection codes are registered (partial fix from v2 retained).
- **Seed-1 evidence:** `apply_grant { programId: 'feed_disaster' }` → `DISASTER_PREREQUISITE_MISSING`, `missingDocuments: []`, no enabling tool.
- **Fix:** add `enablingTool` hints in `registry/programs.ts#apply_grant` (`file_acreage_report`, `enroll_insurance`), state prerequisites in the description, and regenerate `input-schema-fallbacks.json` with `filedDocuments`, `practiceStarted`, `approved`, `conservationCompliant`.

### RF-13 — two divergent disaster-aid paths (still-open, partial)

- **Current status:** PARTIAL. The prior "event must be active at the current tick" defect is fixed: `evaluateDisasterAid` checks event linkage at the loss day (`src/farmbench/engine/disaster-aid.ts:93-102`). But `apply_grant` still uses `evaluateExtendedProgram` (acreage report + insurance, no event) while `claim_disaster_aid` uses `evaluateDisasterAid` (active eligible event + documents, no insurance/acreage report), and both draw on the same `feed_disaster` / `grazing_disaster` pool keys (`src/farmbench/tools/registry/disaster-aid.ts:56-60`, `src/farmbench/tools/registry/programs.ts:230-255`).
- **Fix:** unify both tools behind one eligibility policy and one pool with per-event/per-field dedupe.

### RF-8 — `get_profit_levers` omitted the risk loop (FIXED)

- **Current status:** FIXED. `PROFIT_OPPORTUNITIES` now includes `risk_crop_policy`, `risk_noncrop_policy`, `risk_loss_claim`, `risk_disaster_aid`, with accurate `requires` strings and applicability/score logic (`src/farmbench/engine/profit-opportunities.ts:216-240`, `:363-369`, `:399-469`).

### RF-10 — nightly `NON_CROP_INSURANCE` notice flood (FIXED)

- **Current status:** FIXED. The standing notice was removed from `statusNoticesNight` (`src/farmbench/engine/finance/compliance-night.ts:126-160`); real claim/incident notices are no longer crowded out by it.

### RF-12 — documented insolvency mechanics were dead (FIXED)

- **Current status:** FIXED. `insolvencyRecovery` (`src/farmbench/engine/fsa.ts:72-101`) composes `isInsolvent`, `liquidationPriority` and `debtDischarge`, and is called from `terminalSettlement` in `src/farmbench/engine/scoring.ts:759`, feeding creditor settlement and residual assets.

### RF-18 (NEW) — risk tools missing from generated fallback schemas (still-open)

- **Intent:** every registered tool's provider-facing JSON Schema must expose the arguments its handler accepts (`lat.md/tool-domains#Tool domains#Schema fallbacks`; `src/farmbench/tools/registry.ts#fallbackInputSchema`).
- **Reality:** `TOOL_ARG_KEYS_BY_NAME` has no entries for `complete_upkeep` or `file_acreage_report` (`src/farmbench/tools/input-schema-fallbacks.json`), while `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:24-145`) contains `id` but not `itemId` or `filedAcres`. `fallbackArgKeysFor` therefore omits those keys and `fallbackInputSchema` sets `additionalProperties: false` (`src/farmbench/tools/registry.ts:234-246`, `:148-155`). A schema-driven provider cannot pass `complete_upkeep { itemId }` or `file_acreage_report { filedAcres }` even though the dispatcher handlers work and `filedAcres` is a prerequisite for PP and disaster programs.
- **Fix:** add `complete_upkeep: [..., 'itemId', 'item_id']` and `file_acreage_report: [..., 'crop', 'filedAcres', 'filed_acres']` to the fallback JSON (and regenerate via the tool-schema migration script); keep `COMMON_TOOL_ARG_KEYS` in sync.

### RF-19 (NEW) — non-crop/grant evidence is undocumented and partially unschematized (still-open)

- **Intent:** non-crop claims pay only against a documented loss on an insured asset (`lat.md/information-programs#…#Insurance`; `src/farmbench/engine/non-crop-insurance.ts#deriveNonCropLossCents`).
- **Reality:** `insuredAssetValueCents` matches `policyId` only against real machine/equipment/structure ids (`non-crop-insurance.ts:387-408`), so a policy with an arbitrary id is enrollable but can never produce a loss record. `enroll_non_crop_policy`'s description (`registry/insurance.ts:602-603`) does not state this. `claim_non_crop_loss`'s per-tool fallback keys omit `incidentId` and `apply_grant`'s omit `filedDocuments` (`input-schema-fallbacks.json`), although `eventId` is in the common keys (`input-schema-fallbacks.ts:117`).
- **Seed-1 evidence:** `enroll_non_crop_policy { policyId: 'NC-BIG', sumInsuredCents: 2_000_000 }` → `OK`; `claim_non_crop_loss { lossCents: 5000 }` → `NO_LOSS_RECORD`.
- **Fix:** validate/document the asset link at enrollment; add `incidentId` and `filedDocuments` to the relevant fallback entries; document that evidence is required before quoting or claiming.

### RF-20 (NEW, by-design) — small profit still not demonstrated (still-open)

- **Reality:** seed-1 reference baseline reports `profitCents: -5,634,594`, `profitable: false` (`docs/reference/scripted-year-baseline.json`); seeds 2 and 3 are also negative. The root `README.md` states the shipped scripted driver is not reliably profitable. This is calibration/external-data work, not a risk-loop wiring defect.
- **Fix:** calibrate fixed costs/yields and publish a risk-first season band (tracked with RF-7).

---

## Low — all closed

### RF-14 — zero-payment programmes returned fake `OK` (FIXED)

`livestock_indemnity` / `bee_disaster` still carry `rateCentsPerAcre: 0`, but `apply_grant` now returns a distinct `RATES_PENDING` code with `paymentPendingRates: true` (`src/farmbench/tools/registry/programs.ts:268-289`) and the code is registered in `DOMAIN_REJECTION_CODES` (`tool-codes.ts:452`). The `apply_grant` description also warns rates are provisional (`:198-199`).

### RF-15 — compliance coverage-void never reached insurance (FIXED)

`coverageVoidForFilings` (`src/farmbench/engine/insurance-engine.ts:650-677`) is called at settlement (`src/farmbench/engine/finance/insurance-night.ts:192`) and withholds indemnity for missing/late coverage filings.

### RF-16 — reflection phase rejected read-only tools (FIXED)

`availableToolsForSession` retains `readOnly` / `get_*` tools in reflection (`src/farmbench/runner/dispatcher.ts:482-495`) and read-only rejections do not consume the exit budget (`:625-637`). Seed-1 probe: `get_incident_status` returned `OK` in reflection.

---

## Current status of every v1/v2 finding

| ID | v1 | v2 | v3 (current) | Evidence |
|---|---|---|---|---|
| RF-1 | open (Critical) | FIXED | FIXED | denial-bound appeal, `APPEAL_DENIED/no_denial` probe |
| RF-2 | open (Critical) | FIXED | FIXED | policy/event/acreage gates, `UNLINKED_EVENT` probe |
| RF-3 | open (Critical) | FIXED | FIXED | RMA-derived terms + sales-closing enforcement; ignoredArgs probe |
| RF-4 | open (High) | FIXED (scoped) | FIXED | `requiredCents = sumInsured × 80%` probe |
| RF-5 | open (High) | partial | FIXED | Dec 10 `CLAIM_LATE` probe, RMA helpers wired, deadline in observation |
| RF-6 | open (High) | still-open | FIXED | `complete_upkeep` tool at `registry/finance.ts:786` |
| RF-7 | open (High) | still-open | still-open (partial) | driver id/band exist but script is status-only; no persona |
| RF-8 | open (High) | partial | FIXED | `risk_*` levers in `profit-opportunities.ts:216-240` |
| RF-9 | open (Medium) | partial | still-open (partial) | no enabling hint; `filedDocuments` unschematized |
| RF-10 | open (Medium) | still-open | FIXED | notice removed from `statusNoticesNight` |
| RF-11 | open (Medium) | still-open | FIXED | `DOMAIN_REJECTION_CODES` → `rejected` |
| RF-12 | open (Medium) | still-open | FIXED | `insolvencyRecovery` called at `scoring.ts:759` |
| RF-13 | open (Medium) | still-open | still-open (partial) | loss-day linkage fixed; two paths/pool remain |
| RF-14 | open (Low) | still-open | FIXED | `RATES_PENDING` code returned and registered |
| RF-15 | open (Low) | still-open | FIXED | `coverageVoidForFilings` at `insurance-night.ts:192` |
| RF-16 | open (Low) | still-open | FIXED | reflection reads allowed at `dispatcher.ts:495` |
| RF-17 | n/a | NEW (Critical) | FIXED | evidence-derived loss, hint clamp, recovery cap |

---

## Suggested remediation order

1. **RF-18 / RF-19** — regenerate the risk-tool fallback schemas and bind non-crop policies to real assets; until then a schema-driven provider cannot reliably drive the now-correct handlers.
2. **RF-9 / RF-13** — add enabling-tool hints and unify the disaster paths so the agent can act on prerequisites instead of guessing.
3. **RF-7** — replace the status-only driver with a real risk-first script and add a persona, so the loop is regression-tested.
4. **RF-20** — calibration/external-data work for a demonstrable small profit.

## Verification performed for this re-analysis

- Read all non-test `lat.md/*.md` docs and root `README.md`; read the v1 and v2 persona folders for reference only.
- Re-derived every finding from current source; confirmed call sites for `rmaClaimTimeliness`, `rmaFinalPlantingDay`, `rmaHarvestPriceCentsPerBu`, `complete_upkeep`, `DOMAIN_REJECTION_CODES`, `insolvencyRecovery`, `coverageVoidForFilings`, and the absence of risk-tool fallback entries.
- Ran fixed-seed (`1`) dispatcher probes: orientation reads; hostile enrollment args; non-crop quote/claim clamp and no-loss-record; incident open/respond/contain; timely and Dec-10-late crop loss; appeal denial; prevented-planting gates; acreage report; disaster-grant prerequisite; FSA payment; bankruptcy and score. No live model provider used.
