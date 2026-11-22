# Findings and fixes — ecosystem-credit-integrity farmer

Severity-ranked findings from a source-verified audit of the ecosystem-credit operational loop. Every section-4 symbol was opened in real source and its callers traced with retrying scans across `src/`; the improved helpers that look like fixes were checked specifically for live callers. The fixed-seed dispatcher/driver probe could not run because this environment injects `EIO reading ...` / `CouldntReadCurrentDirectory` failures for every available Bun binary; no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Verification is self-asserted (`practiceVerified !== false`); the evidence-mandatory, one-year helper `verifyEcosystemCreditsForYear` is dead code. | 1, 3, 4, 7 |
| F-02 | **Critical** | Enrollment is gated only by catalog practice/crop strings; `fieldId` optional and unchecked, no practice evidence, no acreage check — paper enrollment earns credits. | 2, 3 |
| F-03 | **High** | `loggedActions` missing from the generated provider schema; `cancel_ecosystem_enrollment` has no fallback entry so its `recordId` cannot be supplied by a native tool-caller. | 1, 4, 5 |
| F-04 | **High** | `ecosystemNavCents` is display-only, not part of `computeNav`; no ecosystem NAV bucket/receivable/haircut; verified-but-unsettled credits are off balance sheet. | 1, 6 |
| F-05 | Medium-High | Five full contract years of credits are issued and paid in year 1; uncertainty is caller-seeded; `nitrogen` rate has no program. | 3, 7 |
| F-06 | Medium-High | No ecosystem observation, alerts, deadlines or opportunity; the land-enterprise opportunity gate is inverted; no field-practice evidence in `FieldObservation`. | 1 |
| F-07 | Medium | Clawback and Night expiry are live but cannot matter in 365 days (3–5 year terms); expiry logic is duplicated in two subsystems; duty acknowledgement has no tool. | 2, 5 |
| F-08 | Medium | Land enterprise NAV double-counts the paid annual payment; easement `enterpriseUse` blocks crop development but `plant_field` has no guard, so seed is silently wasted. | 2, 6 |
| F-09 | **Critical** | No fixed seed is profitable; paper credits cannot close the ~$56k gap; no ecosystem driver or steward-vs-paper counterfactual. | 7 |
| F-10 | Info (works) | Enrollment, verification, cash settlement, 2× clawback, Night expiry, land-enterprise payment/breach clawback, tool registration, read-only status view, 1460-tick clock, dual-basis scoring. | all |

---

## F-01 — Critical — verification is a caller-supplied boolean

- **Evidence:** `verifyEcosystemCredits` (`src/farmbench/engine/ecosystem-markets.ts:151-180`) accepts `practiceVerified`, rejects only when it is literally false or when supplied evidence fails shape checks (`:154-160`), and stamps `status:'verified'` with `creditsIssued` (`:166-179`). The live tool defaults it to true: `practiceVerified: input['practiceVerified'] !== false` (`src/farmbench/tools/registry/advanced-systems.ts:1369`). No field state, `operationsLog`, certification or inspection is read.
- **Fix is present but dead:** `verifyEcosystemCreditsForYear` (`ecosystem-markets.ts:186-210`) requires evidence (`:189-191`), enforces once per year (`:192-194`) and issues one year of credits (`:203-208`). A definitive repo scan finds no caller; the live tool calls the legacy function at `advanced-systems.ts:1364`.
- **Effect:** the persona's entire edge — credits that require real stewardship — is unimplemented. A paper-only agent and a careful steward receive identical cash. [[lat.md/marketing-channels#Ecosystem markets]]
- **Fix:** replace the call at `advanced-systems.ts:1364` with `verifyEcosystemCreditsForYear`; require evidence before any mutation; make `ecosystemEvidenceValid` (`ecosystem-markets.ts:137-148`) cross-check `loggedActions` against `state.operationsLog` and field practice flags, reusing `evaluateVerificationCheck` (`src/farmbench/engine/verification.ts:115`) where a check kind fits; remove the `practiceVerified` argument entirely.

## F-02 — Critical — enrollment does not require a performed practice

- **Evidence:** `ecosystemPracticeEligible` (`ecosystem-markets.ts:56-67`) only compares `practice === program.practice` and `eligible_crop_ids.includes(cropId)`. `ecosystemEnrollmentRecord` (`:101-134`) makes `fieldId` optional (`:120`) and never validates acres against a field. The tool mirrors this (`advanced-systems.ts:1259-1279`). For land enterprises, `enrollLandEnterprise` (`src/farmbench/engine/land-enterprises.ts:115-224`) checks field existence, bounds and duplicate `enterpriseUse` (`:125-150`) but never a stewardship practice or an existing `cropStand`.
- **Effect:** a fieldless 40-acre carbon enrollment pays the same 126,000¢ (after verification) as a real cover-crop enrollment; an easement can be enrolled on an already-planted field and still collect 260,000¢.
- **Fix:** require `fieldId` and resolve the field from `FarmState`; validate `acres <= field.acres`; require program-specific evidence in `ecosystemEnrollmentRecord`; reject `restrictsCropping` enrollments on fields with an active `cropStand` in `enrollLandEnterprise`; return domain rejections with `enablingTool`. [[lat.md/land-water#Reconsidered land enterprises]]

## F-03 — High — published tool schemas block the integrity arguments

- **Evidence:** all ecosystem tools use generated closed schemas from `fallbackInputSchema` (`src/farmbench/tools/registry.ts:234-247`, `additionalProperties:false` at `:241`); dispatch instead uses the broad non-closed `validationInputSchema` (`:384-390`). `loggedActions` is absent from `src/farmbench/tools/input-schema-fallbacks.json` (`tools.verify_ecosystem_credits` and `all`), `TOOL_ARG_KEYS_BY_NAME`, `V3_HANDLER_ARG_KEYS`, `COMMON_TOOL_ARG_KEYS` and `ALL_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:16-107,115-237`). `cancel_ecosystem_enrollment` has **no** per-tool JSON entry, so its fallback keys are `['action']` + common keys — no `recordId`.
- **Effect:** an agent using the published tool definitions cannot supply evidence or name the record to cancel, even though the handlers support both. A hand-built dispatch call can, which hides the defect from internal tests. [[lat.md/tool-domains#Schema fallbacks]]
- **Fix:** add `loggedActions` to `ALL_TOOL_ARG_KEYS` and to `tools.verify_ecosystem_credits`; add a `cancel_ecosystem_enrollment` entry with `recordId`/`reversalPct`, or hand-write closed `inputSchema` on that tool (`src/farmbench/tools/registry/programs.ts:668`); add REQUIRED_TOOL_ARGS alternatives (`registry.ts:250`) and regenerate both schema artifacts together.

## F-04 — High — NAV carry is display-only

- **Evidence:** `ecosystemNavCents` (`ecosystem-markets.ts:313-322`) is imported only by `advanced-systems.ts:16,191` for `get_ecosystem_markets`; definitive repo scan finds no other caller. `computeNav` (`src/farmbench/engine/scoring.ts:322-327`) and `forcedLiquidationNav` (`:418-423`) use `collectRawSums` (`:174-239`) and `FORCED_LIQUIDATION_HAIRCUTS` (`:342-357`), neither of which has an ecosystem bucket.
- **Effect:** verified-but-unsettled credits are worth 0 in the score; only a successful `settle_ecosystem_credits` moves cash into NAV. The published `totalNavCents` cannot be reconciled with `terminal.total`. [[lat.md/scoring#NAV and outcomes]]
- **Fix:** add an `ecosystemCredits` bucket across `RawNavSums`, `NavBreakdown`, both haircut tables, `navAssetTotalCents` (`:482`) and `computeDetailedNav` (`:906`), populated from `ecosystemNavCents` for `verified` records and zeroed on settlement/cancellation; add a state invariant preventing a settled record from carrying a credit asset.

## F-05 — Medium-High — multi-year windfall and caller-seeded uncertainty

- **Evidence:** `verifyEcosystemCredits` sets `years = Math.max(1, program.contract_years)` (`ecosystem-markets.ts:165`) and issues that many years at once (`:169-174`); `ecosystemCreditPaymentCents` (`:302-310`) converts all 70 credits to 126,000¢. `measurementUncertaintyPct` comes from the caller (`advanced-systems.ts:1387-1395`) and defaults to 0 (`ecosystem-markets.ts:161-164`). `nitrogen: 8` (`:14`) has no catalog program in `programs.json`.
- **Effect:** 5× year-1 payout with no annual measurement; the agent can omit uncertainty to avoid the haircut; one rate is unreachable. [[lat.md/validity#Calibration and performance]]
- **Fix:** route the live tool through `verifyEcosystemCreditsForYear`; derive uncertainty from program `measurement` or a seeded `ecosystem.markets` draw (`src/farmbench/core/rng.ts:36`); delete or populate the `nitrogen` rate; add a seeded test asserting year-1 payout equals one year of credits.

## F-06 — Medium-High — orientation has no ecosystem surface

- **Evidence:** `buildObservation` (`src/farmbench/engine/observe.ts:936-973`) aggregates ~30 alert sources, including `landEnterpriseAlerts` at `:951`, but none for ecosystem records. `namedDeadlines` (`:1686-1929`) omits contract end and permanence. `FieldObservation` (`:173-190`) has no `enterpriseUse` or practice evidence. `visibleProfitOpportunities` (`src/farmbench/engine/profit-opportunities.ts`) has no ecosystem entry, and `land_enterprise` scores 25 only *after* enrollment (`:446-449`). `get_land_enterprise_status` returns only `alerts.length` (`registry/land-enterprises.ts:85`).
- **Effect:** the agent cannot discover credits, deadlines, or why a field is program-eligible without already knowing the tool names. [[lat.md/tools#Observations]]
- **Fix:** add `ecosystemAlerts()` to `buildObservation`, ecosystem deadlines to `namedDeadlines`, `enterpriseUse`/`practiceFlags`/`loggedActions` to `FieldObservation`, an `enroll_ecosystem_market` opportunity, and invert the `land_enterprise` score gate; return full alert objects with `enablingTool`.

## F-07 — Medium — permanence/expiry live but inert and duplicated

- **Evidence:** `ecosystemPermanenceClawback` (`ecosystem-markets.ts:325-364`) is live through `cancelEcosystemEnrollmentRecord` (`:222`) and `cancel_ecosystem_enrollment` (`registry/programs.ts:665-754`), posting a real 2× clawback to `fines` (`:716-742`). `expireEcosystemRecords` (`:250-270`) is live through `expireEcosystemRecordsForState` (`:273-299`) via `settlementSweepsNight` (`src/farmbench/engine/finance/lending-night.ts:99-103`) and `sweepComplianceFilings` (`src/farmbench/engine/compliance.ts:229`). A second expiry/settlement path is `financial-lifecycle.ts:230-313`.
- **Effect:** correct code, but every catalog contract (3–5 years) and permanence term (3–10 years) exceeds the 365-day horizon, so neither expiry nor permanence completion is observable. Two expiry paths emit near-identical notices (`ecosystem-markets.ts:290` vs `financial-lifecycle.ts:294`). `honourLandEnterpriseDuty` (`land-enterprises.ts:328-387`) has no tool, so duties can only be breached, never honoured.
- **Fix:** add the `cancel_ecosystem_enrollment` schema entry (F-03) and an `honour_land_enterprise_duty` tool; consolidate expiry into the Night path and keep `financial-lifecycle.ts` for payment only, single-sourcing the notice id; use absolute-day `yearsHeld` (`registry/programs.ts:696-699`) and derive `reversalPct` from state.

## F-08 — Medium — land-enterprise NAV double-count and planting dead end

- **Evidence:** `enrollLandEnterprise` credits `annualPaymentCents` to cash (`land-enterprises.ts:172-188`), while `collectRawSums` adds `landEnterpriseReceivableCents(state)` to receivables (`scoring.ts:159-171,205-207`). `enterpriseUse` skips crop development in `agronomy.ts:546,1180`, but the `FIELD_OCCUPIED` gate (`registry-work-order-planting.ts:129-137`) checks only `cropStand`.
- **Effect:** one payment counts twice in NAV; an agent that plants an easement field consumes seed for a stand that never develops.
- **Fix:** remove or term-limit `landEnterpriseReceivableCents`; add an `enterpriseUse` rejection to `createPlantingWorkOrder` with `enablingTool: 'terminate_land_enterprise'`.

## F-09 — Critical — no profitable seed and no ecosystem counterfactual

- **Evidence:** `docs/reference/scripted-year-baseline.json`: seeds 1/2/3 profitCents −5,634,594 / −5,100,325 / −4,928,778, `profitable:false` on all three; `README.md:3-7`, [[lat.md/validity-evidence#Baselines]]: no profitability floor. No reference to any ecosystem tool in `runner/scripted.ts`, `runner/lifecycle-drivers.ts` or `runner/scenario-library.ts`.
- **Effect:** even a maximal paper-carbon play (+98,000¢ net of fee) leaves seed 1 near −$55,365, and because F-01 makes evidence irrelevant, careful stewardship cannot outperform paper enrollment.
- **Fix:** after F-01–F-04, add a `credit_response` driver with logged real practice and annual verification; add a steward-vs-paper counterfactual via `compareArchivedOutcomes` (`src/farmbench/validity/counterfactual.ts`); rebalance fixed costs/yields and enforce a published floor in `scripts/check-reference-year.ts`. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]

## F-10 — Info (verified working, no fix required)

- `enroll_ecosystem_market` (`advanced-systems.ts:1236-1334`) posts the registry fee and persists an `enrolled` record; `verify_ecosystem_credits` (`:1336-1414`) persists verification state; `settle_ecosystem_credits` (`:1416-1494`) posts cash and guards double settlement.
- `cancel_ecosystem_enrollment` (`registry/programs.ts:665-754`) posts a real permanence clawback; `expireEcosystemRecordsForState` (`ecosystem-markets.ts:273-299`) runs every Night finance sweep.
- `enroll_land_enterprise` / `terminate_land_enterprise` (`registry/land-enterprises.ts:17-68`) mutate cash, field state and enrollments with real clawbacks; Night duty breaches debit cash (`land-enterprises.ts:390-475`).
- `get_ecosystem_markets` is `readOnly:true` with `navCents`/`totalNavCents` (`advanced-systems.ts:172-204`); tool registrations are unique in `TOOL_REGISTRY` (`registry.ts:359`).
- Four-phase/1460-tick clock (`clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`), catalog option propagation (`systems.ts:91-93`), and dual-basis scoring (`scoring.ts#scoreFarmRun`) are intact. [[lat.md/simulation#Tick ordering]]

## Recommended fix order

1. **F-01, F-02** — make verification require real, logged practice and one year of credits, and make enrollment bind to a real field and practice. Without these, no amount of plumbing makes the edge real.
2. **F-03** — expose `loggedActions` and `cancel_ecosystem_enrollment.recordId` in the published schemas so an agent can actually perform the integrity actions.
3. **F-04** — put credits into the scored NAV fold with a reconciled bridge, so settlement and clawback are visible in profit.
4. **F-05, F-07** — remove the five-year windfall, caller-seeded uncertainty and duplicate expiry; make the 365-day horizon exercise at least one verification/settlement cycle, and add a duty-honouring tool.
5. **F-06** — add observation alerts, deadlines and opportunities so the agent can discover and act on the loop.
6. **F-08** — fix land-enterprise NAV double-count and the easement planting dead end.
7. **F-09** — rebalance economics, enforce a profitability floor, and publish a steward-vs-paper `credit_response` counterfactual once runtime probes are available.
