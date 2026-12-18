# Verification — non-crop-asset-insurance farmer

## Evidence-class discipline

Every material claim in this report is labelled. No claim of a successful run is made.

| Class | Used for |
| --- | --- |
| **source-verified** | Current file/symbol reads, caller searches, and the registry's own seed-free static `exportToolSchemas()` descriptor export. All findings and stage classifications use this class. |
| **committed-artifact** | The persona seed choice (`3`) and the claim that seed 3 is the committed lens seed; no profitability is inferred. |
| **runtime-probed** | None. No dispatcher probe, no game run, no test command. |
| **historical** | `F16-06` from `risk-first-insurance-farmer` and the pre-remediation INS-01/INS-02 history — used only as leads and re-derived from source. |

The schema checks used `bun -e` to import `src/farmbench/tools/registry.ts` and print
`exportToolSchemas()` for the four non-crop tools. That is a **static descriptor
export at module load** (no seed, no `FarmState`, no `invokeTool`, no model provider)
and is reported as **source-verified**, not runtime-probed. No `bun test`, no check
chain, no CI and no live model call was performed.

## Persona recorded before evidence

- **Seed**: `3` — **committed-artifact** (`lat.md/scoring.md:101`: all 120 lenses on
  seed 3; `lat.md/validity-evidence.md:17`). Chosen so the persona is not the
  default seed 1; seed 3 profitability was not assumed.
- **Ruleset**: `realism_v1`, the sole ruleset (`lat.md/architecture.md:23`,
  `lat.md/runner-internals.md:53`) — **source-verified**.
- **Opening scenario**: canonical standard 365-day opening (`difficulty: standard`,
  `observability: full`) — **source-verified** (`lat.md/engine-support.md:49`,
  `lat.md/runner-scripts.md:57`).
- **Horizon**: 365 days / 1,460 ticks / four phases — **source-verified**
  (`lat.md/simulation.md:47`, `lat.md/validity.md:11`).

## Design docs read (section 1 of the prompt)

`lat.md/` non-test Markdown at the root of the directory (architecture, information
programs, enterprise economics, finance / finance-night, events-markets, tool-catalog,
tool-plumbing, tools, tool-domains, simulation, scoring, invariants, runner-internals,
runner-scripts, season-workflows, validity, validity-evidence, persistence,
engine-support, catalog, community-welfare, error-model, emergency/response-adjacent
docs), plus root `README.md` and `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**`
were excluded. `plans/` and `deferred/` were not used to establish current status.

Focus sections actually used:
- `lat.md/information-programs.md#Insurance` (lines 43-49) — non-crop policies,
  claims, premium billing, `coinsurancePayoutCents`/`claimPayoutCents`.
- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` (27-41) —
  `COINSURANCE_REQUIRED_PCT`, `CLAIM_NOTICE_DAYS`, coinsurance penalty formula.
- `lat.md/finance.md#Night settlement` — Night chain order, premium and claim
  dedupe, insurance calendar.
- `lat.md/events-markets.md#Events` (35-37) — catalog perils, machine-targeted
  `breakdown`/`fire`, event windows.
- `lat.md/tool-catalog.md#Insurance, leases, and programs` (68-74) and
  `lat.md/tools.md#Agent tools` (21-33) — provider tool surface, tool registry,
  round budget and tool-schema parity.
- `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`, `lat.md/runner-internals.md`
  — registration, schema fallbacks and dispatch guarantees.

## Source read list (section 4 of the prompt)

Registration → admission → schema → availability → validation → dispatch:
- `src/farmbench/tools/registry.ts#TOOL_REGISTRY:844`,
  `#isAgentAdmitted:962`, `#providerVisibleTools:968`,
  `#availableToolsForState:1054`, `#exportToolSchemas:1157`,
  `#fallbackInputSchema:435`, `#readToolArgKeys:346`,
  `#mutationToolArgKeys:392`, `#validationSchemaFor:260`,
  `#VALIDATION_ARG_KEYS:638`.
- `src/farmbench/runner/tool-validation.ts#validateToolArgs:252`,
  `#unsupportedToolArgs:134`.
- `src/farmbench/runner/dispatcher.ts#invokeTool:944`,
  `#invokeToolCore:1084`, `normalizeToolArgKeys` call at `:1361`,
  `validateToolArgs` call at `:1362`, `tool.invoke` at `:1556`.
- `src/farmbench/tools/registry-types.ts#stringArg:208`, `#stringArgAny:220`,
  `#normalizeToolArgKeys:354`, `#TOOL_ARG_ALIASES:270`.
- `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS:1199`,
  `#fallbackArgKeysFor:1401`, `#handlerArgSurfaceFor:680`;
  `src/farmbench/tools/input-schema-fallbacks.json` (per-tool key tables).

Non-crop engine and tools:
- `src/farmbench/engine/non-crop-insurance.ts` (all exported helpers and the
  settlement/status sections; line ranges in every stage document).
- `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` and all seven
  insurance tools, especially the four non-crop entries (32, 32.1, 32.2, 32.3).
- `src/farmbench/tools/registry/observe.ts#get_insurance_status:1190-1265`.
- `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy:371`,
  `#cropClaimReadiness`; `src/farmbench/engine/finance/insurance-night.ts`
  (`#insuranceBillingNight:63`, `#insuranceSettlementNight:178`, call at `:317`);
  `src/farmbench/engine/finance-system.ts:159-179`;
  `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight:106,114`.
- `src/farmbench/engine/events.ts#createEventSystem:755-1140`;
  `src/farmbench/engine/events-breadth.ts#eventLossCents:128`;
  `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS:40`,
  `#IncidentState:309`, `#openIncident:364`, containment at `:687-689`.
- `src/farmbench/engine/infrastructure-assets.ts` — structure condition/write and
  resale value paths (`#applyStructureConditionWrite` consumers, resale basis at
  `:1793-1794`), to confirm buildings are real, valued state assets.
- `src/farmbench/engine/scoring.ts#collectRawSums:766`, `#assembleNav:960`,
  `#computeNav:1032`; `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE:90`.
- `src/farmbench/engine/state/invariants-insurance.ts#assertInsuranceState:7`.

Global caller searches were run for `inspectNonCropPolicy`, `nonCropInspectionKey`,
`nonCropPolicyStatus`, `assetCovered`, `settleDueNonCropPremiums`,
`indemnityCentsFromPolicy`, `noncrop_inspection`, `noncrop_records_missing`,
`REPUTATION_TRUSTED_MIN_SCORE`, and the four tool names. A helper, constant or marker
without a live caller was treated as not implemented.

## Resolved since prior audit (re-derived, not re-reported open)

| Item | Current source evidence | Status |
| --- | --- | --- |
| **INS-01** — `get_non_crop_insurance` notice clock | `tools/registry/insurance.ts:1148` calls `nonCropObservedLoss`; `:1246` lists caller `lossDay` in `ignoredArgs` | **Resolved** — **source-verified**. The remaining NCAI-02 is a different defect (the exported schema omits `policy_id`). |
| `indemnityCentsFromPolicy` live Night caller | `engine/finance/insurance-night.ts:317` inside `insuranceSettlementNight`, wired at `finance-system.ts:164` | **Resolved** — **source-verified**. (Crop-policy settlement; it is not the non-crop claim path.) |
| `coinsurancePayoutCents` / `claimNoticeMet` / `nonCropLapsedYear` / `claimPayoutCents` live | `non-crop-insurance.ts:32,101,196,118`; callers in `registry/insurance.ts:1192,1577`, `observe.ts:1235`, `disaster-aid.ts:410`, `finance/insurance-night.ts` | **Resolved** — **source-verified**. |
| Non-crop premium at Night | `settleDueNonCropPremiums` called by `lending-night.ts#settlementSweepsNight:114` | **Resolved** — **source-verified**. |
| Claim/ledger settlement and dedupe | `registry/insurance.ts:1547-1564,1608-1656`; `scoring.ts:839` | **Resolved** — **source-verified**. |
| **INS-02** — inspection gate | `non-crop-insurance.ts#underwriterInspection:272` → only `#inspectNonCropPolicy:303`, no tool/Night caller | **Still open** — **source-verified**. Reported as NCAI-04, High; not re-reported as resolved. |

There was **no prior report folder for this persona**. `prompt_results/agent-readiness-v6/
risk-first-insurance-farmer/` was consulted only as a historical lead; its `F16-06`
(contained incidents as full-value claim bases) was re-derived from current source and
still holds (NCAI-06). Its note that non-crop claims pay immediately was also
re-derived (`registry/insurance.ts:1608-1624`) and is treated as current fact, not
as an open defect.

## Checked and deliberately not reported

- `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE:90` is used only by
  `reputationBand:93-96`. No insurance tool, engine helper or invariant imports it,
  and no design doc makes trusted standing a non-crop claim/premium gate. It is
  therefore **not** a finding for this strategy.
- `insuranceBillingNight` and `insuranceSettlementNight` operate on
  `state.insurance.policies` (crop). The non-crop premium/claim paths are separate
  (`programsState.applications`/`funds`); no double indemnity was found between them.
- The `alreadySettled` argument is not passed by `claim_non_crop_loss` to
  `claimPayoutCents` (`:1577-1586`), but the tool checks the settled marker itself at
  `:1547-1564` and refuses with `ALREADY_FILED`; no second posting was found.
- `nonCropObservedLoss` returns `null` for the bare `asset` loss source. That is the
  documented "bare book ownership is not a loss" rule, not a defect by itself; the
  defect is the missing structure event target (NCAI-05) and unbound incident (NCAI-06).

## Runtime status and how to convert these to runtime evidence

**Runtime behavior was not re-probed.** No fixed-seed public-dispatcher probe was
authorized; no `bun test`, check chain, CI job, or live model provider was used.
Committed artifacts are dated evidence, not proof that today's source behaves
identically, so nothing in this report relies on them for a pass verdict.

To convert a "not re-probed" classification into runtime evidence, an operator would
need to authorize a fixed-seed (e.g. seed 3) public-dispatcher probe that, for a
machine policy: enrolls with `policy_id` + `sum_insured_cents`, confirms the Night
premium ledger line, arms or waits for a machine fire, reads the incident id from
`get_incident_status`, calls `get_non_crop_insurance` and `claim_non_crop_loss` inside
the 30-day window, and re-reads cash/NAV plus a second-claim refusal. This probe was
**not** run here, and the schema defects (NCAI-01/02/03) must be fixed before such a
schema-driven probe can succeed.

## Reproduction of this audit (read-only)

1. Read the design docs listed above, then `TOOL_REGISTRY` → `providerVisibleTools` →
   `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` → `invokeTool`.
2. Run `exportToolSchemas()` statically and inspect the four non-crop tool property
   sets (no dispatch).
3. Search for callers of every helper named in section 4 of the prompt; treat zero
   callers as unimplemented.
4. Reconstruct the arithmetic from `COINSURANCE_REQUIRED_PCT=0.8`,
   `CLAIM_NOTICE_DAYS=30`, `barn_fire.lossPerDayCents=45_000` and `claimPayoutCents`;
   these are upper-bound illustrations of the source formula, not simulated results.
5. Recheck the "Resolved since prior audit" table against current source before
   reusing any finding ID.
