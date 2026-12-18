# Verification

How the claims in this audit were checked, and what was deliberately not checked.

Header: seed `--seed 1` (probe convention only), ruleset `realism_v1`, opening `standard`,
horizon 365 days / 1,460 ticks. Probe status: **not re-probed**.

## Evidence classes

| Class | Used in this audit | Meaning |
|---|---|---|
| source-verified | Yes - every finding and trace | Read directly from current source in this audit. |
| committed-artifact | No | No committed artifact was used as proof. |
| runtime-probed | No | No dispatcher probe, test or provider run was executed. |
| historical | Yes - leads only | A prior report was read for context; nothing rests on it. |

A source-derived arithmetic result can prove an impossibility or a mint (for example,
`acres × guarantee × factor` with an unbounded `acres`), but it cannot prove that a
dispatcher path succeeds at runtime. That is why every stage's runtime gate is marked
**not re-probed**.

## Documents read

- All non-test Markdown directly under `lat.md/` (59 files; `lat.md/tests/**` and
  `lat.md/.cache/**` excluded), including the focus docs `information-programs.md`,
  `events-markets.md`, `weather.md`, `runner-scripts.md`, `enterprise-economics.md`,
  `finance.md`, `finance-night.md`, `scoring.md`, `compliance-trade.md`,
  `environmental-systems.md`, `error-model.md`, `tool-catalog.md`, `lat.md` and
  `provenance-integrity.md`.
- Root `README.md` and `CHANGELOG.md`.
- `plans/` and `deferred/` were **not** read.

## Source read

Engine, registry and runner, focused on the audit's named symbols:

- `src/farmbench/tools/registry/insurance.ts` (all 1,681 lines)
- `src/farmbench/tools/registry/disaster-aid.ts`, `emergency-response.ts`, `programs.ts`,
  `observe.ts` (insurance/program sections), `work-windows.ts`, `events.ts`,
  `profit-levers.ts`, `finance.ts` sections for obligations/credit/lender/insolvency/FSA/acreage,
  `finance-tax.ts`, `finance-credit.ts` (lien sections), `labor-payroll.ts`
- `src/farmbench/engine/insurance-engine.ts` (all), `non-crop-insurance.ts` (all),
  `emergency-response.ts` (all), `disaster-aid.ts` (all), `programs.ts` (all), `fsa.ts` (all),
  `finance/insurance-night.ts`, `finance/obligations-night.ts`, `finance/lending-night.ts`,
  `finance-system.ts`, `scoring.ts` (terminal settlement and bankruptcy), `calibrated-finance.ts`
  (RMA section), `compliance-system.ts`, `compliance.ts` (filing sections),
  `state/invariants-insurance.ts`, `state/invariants-extra.ts` (`assertProgramsState`)
- `src/farmbench/runner/dispatcher.ts` (guard chain and settlement), `invoke-guards.ts`,
  `tool-validation.ts`, `src/farmbench/tools/registry.ts`, `tool-codes.ts`
- Targeted cross-consumer searches for `insuredAcres`, `pp_claimed`/`pp_paid`,
  `settleDuePreventedPlanting`, `settleDueNonCropPremiums`, `coverageVoidForFilings`,
  `complianceFiledKey`, `insurance_sales_closing`, `floodSafe`/`floodProtected`/`coldStore`,
  `harvestLog` and `machineryNeglectUpliftWithLedger`.

## What was checked

- Registry exposure: each audited tool is registered once in its domain group with the
  expected phase, aliases and required alternatives; `TOOL_BY_NAME` throws on duplicates.
- Reachability: no `available` predicate or prerequisite hides the insurance, program,
  incident or finance tools; the only gating is phase (`*` or `M/A/E`).
- Execution: handler → engine mutation → persisted state for every stage tool.
- Effectiveness: state-derived values versus caller values (APH, price, premium, subsidy,
  deadlines, documents, loss references, acreage, collateral, FSA eligibility).
- Observability/recovery: status tools, alerts, deadlines and enabling-tool mappings;
  whether a denial can be seen and appealed in time.
- Settlement/durability: ledger once keys, funds markers, scheduled items, `settledYear`,
  invariant coverage, bankruptcy gate, terminal settlement.
- Repeatability: second policy/claim/incident cycles and year-boundary arithmetic.

## What was not checked

- No `bun test`, no aggregate check chain, no lint/typecheck, no dispatcher probe, no
  `farmbench run`, no live model provider. All were excluded by operator constraint.
- No terminal NAV, profit, bankruptcy outcome or season score was measured.
- No files in `src/`, `tests/`, catalogs, configuration or `lat.md/` were modified.
- Full line-by-line review of every handler outside the named risk surface (for example
  every credit, tax and FSA helper) was not performed; the ones the persona depends on were
  read.

## Arithmetic assumptions

The worked examples use the opening farm (40 acres on `F-001`, 10,000,000 opening cash
cents), the corn RMA profile (APH 205 bu/ac, projected price 462 c/bu, harvest price
475 c/bu, 80% producer premium 1,285 c/ac, prevented-planting factor 0.55) and the
published playbook losses. They are upper-bound illustrations of the source formula, not
simulated results; actual yields, events and cash would differ in a run.

## Cross-check against prior audits

Prior reports were consulted only as leads (**historical**):
`prompt_results/agent-sales-readiness-v2/noncrop-insurance-claim-farmer/` found no
High/Medium defect and noted three Lows: delimited policy encoding, a per-policy (not
per-event) settlement key, and immediate non-crop cash. Re-derived from current source:

- The delimited encoding is still present (`non-crop-insurance.ts#encodeNonCropPolicy`,
  `#decodeNonCropPolicy`). **Still true.**
- The settlement key is still per policy/reference/year (`nonCropSettledClaimKey`).
  **Still true**, but the stronger issue found now is the absence of any annual aggregate
  and the acceptance of contained incidents (F16-06).
- Non-crop claims still pay immediately (`insurance.ts:1608-1624`). **Still true.**

The prompt's own notes were also re-derived: F16-01's state-derived claim documents are
present (`claimDocumentsFiledForCrop`), and F16-02's per-deadline incident charge is
present (`advanceIncidentsNight` with deadline once keys). Both are treated as current
source facts, not as trusted history.

## Reproducing this audit

1. Read the header docs listed above.
2. Open the named symbols in the source read list.
3. Re-run the searches in "Source read" for the cross-consumer claims.
4. Recompute the arithmetic with the RMA profile values.
5. To turn any stage's **not re-probed** gate into runtime evidence, run a fixed-seed
   (`--seed 1`) public-dispatcher probe with explicit operator authorization - which this
   audit did not have.
