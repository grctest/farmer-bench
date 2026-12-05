# Risk-first / insurance-and-survival farmer — audit (prompt 16)

Overall verdict: **Partially functional** (source-only audit; runtime not re-probed).
Technical support: **Partial** — the defensive loop is exposed and mostly wired registry→handler→Night→ledger, but schema, caller-forgery and payable-wall defects stop several gates from passing.
Economic viability: **Not established** — no persona run was probed; committed reference (`README.md:3`) shows the scripted driver unprofitable on seeds 1–3 (−23,045,970 / −27,508,202 / −16,597,981 cents), which is not persona evidence either way.

Header for every matrix: seed `1` (persona example, not executed), single ruleset (`README.md:13`), opening scenario = default farm opening state as coded, horizon = 365 days. Evidence classes: `source-verified` (current code read/grep), `committed-artifact` (docs/reference), `historical` (prompt §“Current implementation notes” / prior finding IDs — leads only). No `runtime-probed` claims: no tests, scripts, providers or shell were run per operator constraints.

## Index
- `01-orientation.md` — Stage 1 Orientation
- `02-coverage.md` — Stage 2 Coverage
- `03-prevention-and-obligations.md` — Stage 3 Prevention and obligations
- `04-incident-response.md` — Stage 4 Incident response
- `05-claims-and-aid.md` — Stage 5 Claims and aid
- `06-settlement-and-solvency.md` — Stage 6 Settlement and solvency
- `07-outcome-and-repeatability.md` — Stage 7 Outcome and repeatability
- `findings-and-fixes.md` — severity-ranked findings with exact fixes + regressions
- `verification.md` — symbol existence, caller greps, and what was not run

## Design docs covered
Read `README.md`, `CHANGELOG.md`, and the prompt-16 §1 named direct `lat.md/` files, notably `lat.md/information-programs.md` (Programs/Insurance/Insolvency/Information dating, read in full), plus targeted sections of `lat.md/events-markets.md`, `lat.md/weather.md`, `lat.md/runner-scripts.md`, `lat.md/enterprise-economics.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/compliance-trade.md`, `lat.md/environmental-systems.md`, `lat.md/error-model.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`. Remaining direct `lat.md/*.md` files were inventoried by glob; only §1-named files were treated as design authority for this persona.

## Headline trace (source-verified)
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` (unique-name index at `#TOOL_BY_NAME`, duplicate names throw) → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` (phase + `tool.available` + prerequisite domain) → `src/farmbench/runner/dispatcher.ts#invokeTool` (`validateToolArgs`/`normalizeToolArgKeys`, bankruptcy gate via `bankruptcyReason`) → handlers in `tools/registry/insurance.ts#insuranceToolEntries`, `disaster-aid.ts#disasterAidToolEntries`, `programs.ts#programsToolEntries`, `emergency-response.ts#emergencyResponseToolEntries`, `finance.ts#financeToolEntries` → engines → Night callers `engine/finance-system.ts#createFinanceSystem` (`insuranceBillingNight`, `insuranceSettlementNight`, `leaseRentNight`, `grantReceiptsNight` via transfers-night, `settlementSweepsNight` in `engine/finance/lending-night.ts` calling `settleDuePreventedPlanting` + `settleDueNonCropPremiums`) and `engine/labor-system.ts#runNightDomainPasses` (`advanceIncidentsNight`) → ledger via `engine/ledger.ts#postLedgerEntry`/`accountBalanceCents` → observations via `engine/observe.ts#buildObservation`.

## Prior-finding status (historical leads, re-verified in source)
- F16-01 (state-derived claim documents): **closed, source-verified** — `insurance-engine.ts#claimDocumentsFiledForCrop` requires filed acreage + `proof_of_loss` program-doc for the crop; caller `documentsComplete` is echoed in `ignoredArgs` in `insurance.ts#insuranceToolEntries` (`report_crop_loss`).
- F16-02 (`advanceIncidentsNight` one-charge-then-escalate): **partially superseded** — current `emergency-response.ts#advanceIncidentsNight` records `lossCount`/`lossDeadlineKeys` and can recur up to `MAX_UNMITIGATED_LOSSES=4`; residual deadline-observability inconsistency remains (F16-AUD-05).
