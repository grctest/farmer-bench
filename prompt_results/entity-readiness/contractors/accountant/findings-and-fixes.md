# Findings and fixes - accountant (`accountant`)

Counts: Critical 0 - High 0 - Medium 4 - Low 4.
All findings are **source-verified**; none are runtime-probed. Runtime behaviour is **not re-probed**.

---

## ACT-01 (Medium) - The accountant reply writes the year's tax election and filed-return markers itself

- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/consultation.ts:600-620` (markers), `:660-680` (application); `src/farmbench/engine/tax.ts:293-301`; `src/farmbench/tools/registry/finance-tax.ts:167-200`.
- **Why:** when the projection quality is at least 0.5 the reply adds `tax_election:<year>:<assetClass>` and `tax_filed:<year>:<income>:<deductions>:<prepaidApplied>` to `programsState.applications`. Those markers make `set_tax_election` return `ALREADY_ELECTED` and `file_tax_return` return `ALREADY_FILED` for the year, and they are written without `applyTaxElection`'s basis/class validation or the filing tool's day-300 window and deduction checks. The election asset class is whatever is current (default machinery), so the agent's own election choice is pre-empted by an advisory consult.
- **Fix:** the consult should return an *advisory* election/filing document (e.g., a distinct `accountant_advice:` key) that the agent consumes through `set_tax_election`/`file_tax_return`; or, if it is meant to file, call the same validated authorities and disclose that it spends the year's election and filing.
- **Positive regression:** a good accountant reply yields advice that the tax tools can consume; the agent can still choose a different asset class, and an early-day reply cannot file before day 300.
- **Negative regression:** a projection below the quality floor still yields no election/filing marker, and a duplicate filing is still refused.

## ACT-02 (Medium) - The cash-flow projection key is yearless and never expires, so old projections satisfy later lender packages

- **Evidence:** source-verified.
- **Location:** `consultation.ts:585-598` (key without year), `:1594-1616` (`resolveProjectionArtifact` ignores expiry), `src/farmbench/engine/lender.ts:596-635` (`lenderFiledDocuments` accepts yearless keys for any year).
- **Why:** the projection is filed as `lender_doc:cash_flow_projection:<consultId>` with no year stamp, and neither resolution nor package completeness checks the consultation's `expiresYearIndex/expiresDay`. A year-1 projection therefore counts toward every later year's package, and a stale projection can back a new operating-line review. Only `file_lender_package`'s own re-stamping is year-aware.
- **Fix:** require a fresh, year-scoped projection at package filing (stamp the year on the consult key or check `consultationIsFresh`/the request year in `resolveProjectionArtifact`), and remove or expire prior-year projection keys.
- **Positive regression:** a year-2 package needs a year-2 projection; an expired projection returns `MISSING_DOCUMENT` with the consult as the enabling tool.
- **Negative regression:** a fresh projection from this year still resolves and file once.

## ACT-03 (Medium) - The global 24-consult cap is lifetime, and the readout counts lifetime use against a per-year cap

- **Evidence:** source-verified.
- **Location:** `consultation.ts:95,388-398,1330-1345`; `src/farmbench/tools/registry/consultation.ts:188-195`.
- **Why:** resolved requests are never pruned, so the 24-record cap permanently exhausts the consult tool, while the per-specialist 6 cap resets each year. The status and alert counters sum lifetime requests, so year 2 can show 6/6 for the accountant while the engine would allow another.
- **Fix:** prune resolved/expired records or make the global cap per-year; count per-specialist use for the current year and label it.
- **Positive regression:** a year-2 accountant request succeeds after six year-1 consults; the readout shows 0/6.
- **Negative regression:** the seventh accountant consult in one year is still refused without charge.

## ACT-04 (Medium) - A `seek_second_opinion` accountant reply cannot be resolved

- **Evidence:** source-verified.
- **Location:** `consultation.ts:1019-1028`; `:570-575` (low-quality suggestion); `:1112-1128` (enabling tool).
- **Why:** when projection quality is below 0.6 the accountant reply's suggestion is `seek_second_opinion`, and `consultEnablingTool` names `manage_consultation action=resolve_second_opinion`. But `resolveSecondOpinion` accepts only agronomist/crop and nutritionist/nutrition, so the accountant action returns `PRECONDITION_FAILED`. The agent's only recovery is another paid consult.
- **Fix:** accept accountant/finance records in `resolveSecondOpinion` (reconciling a second accountant reply) or map the accountant's low-quality reply to an explicit re-request/refile action instead of `seek_second_opinion`.
- **Positive regression:** a low-quality accountant reply can be resolved against a second accountant reply, or the alert names a working tool.
- **Negative regression:** crop and nutrition reconciliation is unchanged and no extra fee is charged.

## ACT-05 (Low) - The accountant is standing-neutral: no counterparty reputation exists

- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/reputation.ts:18-41`; `consultation.ts:477-508,697-720,1490-1510`.
- **Why:** `COUNTERPARTY` has no `accountant` key, and the consult path adjusts standing only for vet, agronomist/cropConsultant and nutritionist. No reputation band is read or written, so a trusted or damaged accountant relationship cannot exist in the model.
- **Fix:** either add an accountant counterparty with a defined effect (or explicitly document the neutrality in the catalog/status), so the absence is a published design decision rather than an omission.
- **Positive regression:** the status output states "standing-neutral" (or a standing value exists and moves on booking/settlement).
- **Negative regression:** no other counterparty's standing is affected by an accountant consult.

## ACT-06 (Low) - The accountant alert does not name the real next action

- **Evidence:** source-verified.
- **Location:** `consultation.ts:1112-1128`.
- **Why:** `consultEnablingTool` maps finance replies through the generic suggestion switch: `no_action` -> `none` even when a projection artifact is ready for the lender package, and `change_plan` -> `record_crop_plan` (a crop tool) rather than a tax or lender action. `seek_second_opinion` -> `resolve_second_opinion`, which is dead for the accountant (ACT-04).
- **Fix:** add a finance branch that names `file_lender_package` for a ready projection and `set_tax_election`/`file_tax_return` for tax advice, and only name `resolve_second_opinion` when it can work.
- **Positive regression:** a resolved accountant projection alerts `file_lender_package`.
- **Negative regression:** other specialists' mappings are unchanged.

## ACT-07 (Low) - `request_consultation` is an alias entry, not a primary registration

- **Evidence:** source-verified.
- **Location:** `src/farmbench/tools/registry/consultation.ts:391-410`; `src/farmbench/tools/registry.ts:1066`.
- **Why:** the documented request entry point is a spread alias over `manage_consultation`; the schema is shared, so no argument is missing.
- **Fix:** correct the documentation or make the documented name primary.
- **Positive regression:** docs and registration agree.
- **Negative regression:** both names route to the same handler.

## ACT-08 (Low) - Projection quality above the floor changes nothing downstream

- **Evidence:** source-verified.
- **Location:** `consultation.ts:1585-1616`; `src/farmbench/tools/registry/finance-credit.ts:690-720`.
- **Why:** quality is continuous and persisted, but the lender gate only tests `>= MIN_PROJECTION_QUALITY` (0.5); a 0.51 and a 0.99 projection produce the same package result and terms.
- **Fix:** either document that quality is only a pass/fail gate, or scale a lender term (e.g., spread) with the projection quality.
- **Positive regression:** the docs or the lender terms reflect the quality distinction.
- **Negative regression:** a projection below 0.5 is still refused.

---

## Shared notes

- S-02 is resolved for the accountant (cancel reverses booking standing - and the accountant has no counterparty to reverse, so nothing is moved).
- The accountant's cancel refunds the full fee (unlike vet/agronomist/nutritionist).
- The fee, lag, Night reply and lender-artifact settlement are live in current source; the remaining defects are the marker side effects and freshness.
