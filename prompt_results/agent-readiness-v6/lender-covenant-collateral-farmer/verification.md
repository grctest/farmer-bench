# Verification record

## Scope and configuration

- **Repository revision:** `412ab859d`.
- **Audit date:** 2026-12-29.
- **Persona:** lender-covenant and collateral farmer; a full-season, bankability-focused operator.
- **Planned reference setup:** seed `1` (fallback fixed seed), ruleset `realism_v1`, canonical opening `standard`, horizon `365` days / `1,460` ticks.
- **Runtime status:** no fixed-seed public-dispatcher probe was run; no operator authorization was supplied. No `bun test`, full check chain, or live model provider was run.
- **Source-only evidence scope:** design docs in `lat.md/` (all non-test Markdown directly under the directory), root `README.md` and `CHANGELOG.md`, plus current source under `src/farmbench/**`.

## Evidence classes used

| Evidence class | Use in this audit |
| --- | --- |
| **source-verified** | Primary evidence. Current handlers, engine functions, Night callers, schemas, registry entries, invariants, and scoring are the basis of the findings. |
| **committed-artifact** | Not used to establish current runtime status. |
| **runtime-probed** | None; no dispatcher probe was executed. |
| **historical** | Prior audit notes and finding IDs were noted only after forming current source findings; they do not establish current status. |

## What was verified

### Exposure and reachability

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY` builds one sorted registry and rejects duplicate names via `TOOL_BY_NAME`.
- `providerVisibleTools` and `exportToolSchemas` expose the admitted registry entries. Finance read tools are phase `*`; finance mutations are `M/A/E`.
- `availableToolsForState` applies phase and state predicates; the lender/credit tools have no prerequisite domain.
- `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` and `src/farmbench/tools/registry/schema-extras.ts#schemaWithExtraArgs` supply the finance schemas. Static registry inspection confirmed that `get_lender_status` accepts guarantee what-if fields, and `get_credit_status` accepts the `whatIf`, `rating`, `product`, and amount fields.
- `src/farmbench/runner/tool-validation.ts#validateToolArgs` validates against the declared schema, `normalizeToolArgKeys` mirrors aliases, and `src/farmbench/runner/dispatcher.ts#invokeTool` applies guards, validation, idempotency, handler invocation, state-invariant checks, and state commit.

### Lender state and Night wiring

- `src/farmbench/engine/lender.ts#covenantInputsFromState`, `covenantResults`, and `checkLenderCovenants` are the covenant path. The seven covenant results, thresholds, day-275 pre-check, day-306 remedy, 25,000c waiver fee, rate step-up, cure day 313, and default markers are present.
- `src/farmbench/engine/finance/lending-night.ts#covenantsNight` is called at the end of the Night finance chain (`src/farmbench/engine/finance-system.ts#createFinanceSystem`), after interest, settlement sweeps, and other Night effects.
- `eligibleCollateralFromState` and `borrowingBaseFromState` derive grain-with-receipts, prepaid inputs, owned land equity, tagged livestock, and insured growing crops from state. The current `M-43-1` claim is not reproduced.
- `recordCollateralPledge`, `recordLienRelease`, `lienSaleGuard`, `lienSaleStatusForLot`, `lenderPackageStatus`, `operatingLineRollover`, `rolloverOperatingLine`, and `guaranteePricingCents` are live source functions.
- Credit application, scheduled disbursement, term-loan issuance, interest, guarantee fee, returned-payment, supplier-hold, denial, overdraft-distress, and NAV functions exist and are wired.

### Dispatcher and schema parity

- Schema keys for the lender/credit tools are generated from `TOOL_ARG_KEYS_BY_NAME` and per-tool alias lists; no duplicate provider-facing name was found.
- Handler-side reads for finance tools are covered by the same fallback schema with explicit extras. The read path is read-only; the mutation path returns replacement state and is checked by the dispatcher.

### Observation and recovery

- `get_lender_status`, `get_credit_status`, `get_upcoming_obligations`, `get_credits`, and the finance observation tail provide status. Refusals generally return a specific code and an enabling tool; the `SALE_REQUIRES_LIEN_RELEASE` path returns `pay_off_lien` or `release_lien` based on payoff state.
- `enablingTool` strings are validated against the registry by a fail-closed install check (`src/farmbench/engine/enabling-tool-integrity.ts#assertRegisteredToolsInstalled`).

### Ledger, NAV, invariants, and persistence

- `src/farmbench/engine/ledger.ts#postLedgerEntry` rejects unbalanced or closed-period postings and uses a monotonic posting sequence.
- `src/farmbench/engine/scoring.ts#collectRawSums`, `computeNav`, `reconcileNavBreakdown`, and `assertNavBreakdownReconciles` include term loans, operating debt, and obligations and enforce the assets-minus-liabilities identity.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` checks ledger cash, term-loan ledger equality, and operating-line debt plus accrued interest equality.
- `src/farmbench/engine/finance.ts#settleDueCreditDisbursements` issues term loans once per due scheduled item and removes the item; `assertFinance` and the ledger checks see the resulting state.
- No runtime evidence was collected for persistence across a full 365-day replay; the persistence claim is limited to source-verified code paths and existing invariant/test references.

## Prior finding cross-check

| Finding | Current status | Evidence |
| --- | --- | --- |
| **LEND-01** — unconsented operating-line draw leaves a permanent `new_debt_without_consent` marker | **Not reproduced** | `borrow_operating_line` writes the marker only for an explicit denied `consent: true` request (`src/farmbench/tools/registry/finance.ts#borrow_operating_line`). The marker is year-scoped through `withCovenantMarker`, and `checkLenderCovenants` clears it on a clean year. This contradicts the historical note, not the current source. |
| **M-43-1** — livestock and insured-crop collateral missing | **Not reproduced** | `src/farmbench/engine/lender.ts#eligibleCollateralFromState` computes both. |
| **M-43-3** — guarantee fee preview | **Source-present** | `get_lender_status` with `whatIf: true` returns the `guarantee` pricing quote; `request_credit` posts the live fee. |
| **L-43-4** — duplicate package-status path | **Not reproduced** | `file_lender_package` has one package-status computation and no duplicate status branch. |

## Results by stage

| Stage | Technical result | Economic result |
| --- | --- | --- |
| 01 Orientation | Partially functional | Not established without a runtime run; the read surface is present but D-rating and pending-item disclosures are incomplete. |
| 02 Covenant tests | Partially functional | Enforcement is source-present, but term-loan-only borrowers are skipped and one covenant is inert. |
| 03 Collateral | Partially functional | Valuations and lien guards are live; livestock pledge is unresolved and effective headroom is under-reported. |
| 04 Review windows | Partially functional | The package/filing/rollover logic is live, but year-zero rollover is structurally unreachable and re-filing can degrade terms. |
| 05 Guarantees | Fully functional | The live fee/rate/scheduling path is source-present; the what-if path is a quote only. Economic value depends on user credit needs and catalog rates. |
| 06 Distress interaction | Partially functional | Micro-credit and holds are bounded; returned-payment gaming and on/off-by-one distress weaken the economic guarantees. |
| 07 Credit access | Partially functional | The product application and settlement path is wired; the foundation has a D-status disagreement, a servicing limit bypass, and incomplete pending visibility. |

## Overall verdict and limits

- **Overall verdict:** **Partially functional**.
- **Technical support:** sufficient surface and engine wiring exists for a substantial lender-relationship loop, but the three High defects above (LCF-01, LCF-02, LCF-03) and the D-rating read mismatch (LCF-04) prevent classifying it fully functional.
- **Economic result:** **not verified and not claimed**. The audit did not run a fixed-seed 365-day season. The year-zero prior-return impossibility is a source-derived structural constraint; it is not an observed profitability result. A positive fixed-seed runtime probe remains the next evidence step, with explicit operator authorization.
- **No source, test, catalog, configuration, or `lat.md/` files were modified.**
