# Findings and fixes: ARC/PLC (`arc_plc`)

Evidence: **source-verified** against the current tree. No runtime probe was run. Finding IDs (`FA-xx`) are preserved from `core_plans/_work/findings_index.jsonl` as historical leads; every statement below was re-derived from current source. Severity scale: Critical (core-loop blocker / state corruption / harness crash / money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

## Summary table

| ID | Severity | Finding |
|---|---|---|
| FA-01 | High | ARC benchmark price is caller-supplied — no state price authority |
| FA-02 | High | Payment limit applied per crop, not as a shared per-person cap |
| FA-03 | Medium | `get_programs` hides pre-election eligibility, base acres and the published constants |
| FA-04 | Medium | Program-document closure marker is not year-scoped |
| FA-06 | Medium | FSA observation/enabling-tool gaps (pre-enrolment deadlines, no `buildObservation` slice, non-payable enabling tool) |
| FA-05 | Low | Election crop list hard-coded to three crops although four have reference prices |
| FA-07 | Low | AGI gate falls back to the cash balance as a proxy |
| FA-08 | Low | Generic `PROGRAM_CONFLICT` hides the real ineligibility reason |
| FA-09 | Low | Missing or zero spot price silently maximizes the payment |
| FA-13 | Low | Replay notice can claim a payment the ledger once key suppressed |
| DOC-01 | Low | Stale advisory-boundary prose for `crpEnrollmentEffects` |

No Critical finding was established. No finding requires a source change to be performed by this audit (audit-only).

---

## FA-01 — High — ARC benchmark price is caller-supplied

**Where.** `src/farmbench/tools/registry/finance-filings.ts#record_arc_benchmark:207-295` reads `priceCentsPerBu` or `price` at `:243-245` and passes it to `src/farmbench/engine/programs.ts#recordArcBenchmark:1437-1494`, which validates it only as a positive whole integer (`:1457-1461`) and uses it directly in `arcBenchmarkRevenueCents(averageYield, price)` at `:1472-1475`. The benchmark is stored in `programsState.funds['fsa_arc_benchmark_<crop>']` (`:1486-1489`) and read by `#postFsaArcPlc:1647-1649,1687-1691`; the guarantee is `benchmark × 86%` capped at `benchmark × 10%` per acre (`#arcPaymentCents:432-441`).

**Why it matters.** Unlike `referenceYieldBuPerAcre`, which is state-derived and validated (`finance-filings.ts:246-258`, `programs.ts#validateArcBenchmarkAgainstState:1395-1419`), the price has no authority. A caller can raise the benchmark by supplying a large `price`, raising the guarantee and the payment up to the 10%-of-benchmark per-acre cap and the per-crop payment limit. The published reference price table `FSA_CALIBRATED_REFERENCE_CENTS` (`calibrated-finance.ts:278-283`) is used for PLC and for the readout but not to bound ARC pricing. This is economically exploitable (High) and materially contradicts the docs' "caller assertion … cannot set a program payment" claim (`lat.md/information-programs.md:7`).

**Exact fix.**
- In `finance-filings.ts#record_arc_benchmark`, derive the effective price from `FSA_CALIBRATED_REFERENCE_CENTS[crop]` (or a bounded, persisted realized-close history), pass it to `recordArcBenchmark`, and add any caller-supplied `price`/`priceCentsPerBu` to `ignoredArgs` (echo contract per `lat.md/tool-domains.md#Ignored argument policy`).
- In `programs.ts#recordArcBenchmark`, add a `referencePriceCentsPerBu` input and reject a caller price that diverges from it (or remove the caller price input entirely and take the price from the authority). Keep the integer-cent and positive-price guards.
- Update `FsaPaymentReadout`/`get_programs` to show the state-derived price basis so the agent sees the same authority.

**Positive regression.** With `price` equal to `FSA_CALIBRATED_REFERENCE_CENTS[crop]`, a recorded benchmark equals `olympicAverageYield × reference` and `postFsaArcPlc` pays the same amount as `fsaPaymentReadout` projected at day 215.

**Negative regression.** Pass `priceCentsPerBu = 10 × reference`: the recorded benchmark is unchanged, the argument appears in `ignoredArgs`, and the ARC payment does not increase. A call with no price also succeeds using the authority instead of failing `VALIDATION_ERROR`.

---

## FA-02 — High — Per-crop payment limit, not a shared per-person cap

**Where.** `src/farmbench/engine/programs.ts#plcPaymentCents:394-412` (`:399` default limit, `:411` `Math.min(paymentLimit, payment)`) and `#arcPaymentCents:423-443` (`:430`, `:442`). `#postFsaArcPlc:1533-1545` builds one election per crop and calls these helpers once per crop without passing a shared `paymentLimitCents`, so every crop gets its own 12,500,000c ceiling (`FSA_PAYMENT_LIMIT_CENTS:319`).

**Why it matters.** The published term is a per-person limit. A farm elected on four eligible crops can receive up to `4 × 12,500,000c = 50,000,000c` in one year; the same constant is published in `FSA_CALIBRATED_RULES.paymentCapCents` (`calibrated-finance.ts:292`) as a single cap. This is an economically exploitable gap (High): the operator can split acreage across crops to multiply the benefit without any state change to eligibility.

**Exact fix.**
- In `#postFsaArcPlc`, before the crop loop compute a single `remainingLimitCents = FSA_PAYMENT_LIMIT_CENTS` and thread it into each `arcPaymentCents`/`plcPaymentCents` call as `paymentLimitCents`; subtract the net posted amount after each crop, and stop when the remaining limit reaches zero.
- Because sequestration reduces the net before posting (`fsaNetPaymentCents`, `calibrated-finance.ts:315-317`), decide and document whether the gross or net amount consumes the cap; make the helper take the same basis as the posting.
- Mirror the shared remaining limit in `fsa.ts#fsaPaymentReadout` so the advisory estimate cannot exceed the settlement cap.

**Positive regression.** Two crops each computing a 10,000,000c gross payment post at most 12,500,000c total (net of sequestration) and both carry `fsa_paid:` markers.

**Negative regression.** A single crop computing 5,000,000c receives its full computed payment, unchanged by the shared-limit plumbing.

---

## FA-03 — Medium — `get_programs` hides pre-election eligibility, base acres and constants

**Where.** `src/farmbench/tools/registry/observe.ts#get_programs:1304-1413`: `electionCrops` at `:1316-1329` is derived only from applications starting with `arc_plc:`, and `fsaPrograms` at `:1330-1373` therefore emits no FSA row before enrolment. No field named `agiCeilingCents`, `paymentLimitCents` or `baseAcreFactorPct` is published anywhere in the response (`:1378-1410`).

**Why it matters.** The agent that must decide whether to enrol cannot see its own base acres, AGI headroom or the published terms; it must learn them by a rejected `apply_grant`. The constants are state-derived (`programs.ts:319-327`, `calibrated-finance.ts:286-295`) but not disclosed — material agent friction and a hidden-state gap (Medium).

**Exact fix.** In `observe.ts#get_programs`, build the FSA row set from the union of `electionCrops` and every crop key in `state.programs.baseAcres` with a positive value; for un-elected crops call `fsaEligibilityForState` and emit `eligible`, `eligibilityReasons`, `baseAcres`, `enrolled:false`, deadlines and enabling tools. Add a top-level `arcPlcTerms` object with `agiCeilingCents: FSA_AGI_CEILING_CENTS`, `paymentLimitCents: FSA_PAYMENT_LIMIT_CENTS`, `baseAcreFactorPct: FSA_BASE_ACRE_FACTOR_PCT`, `arcRevenueGuaranteePct: ARC_REVENUE_GUARANTEE_PCT`, `arcMaxPaymentPct: ARC_MAX_PAYMENT_PCT` and the year-to-date paid total from `fsa_paid:` markers.

**Positive regression.** On a fresh opening with base acres but no election, `get_programs` returns an `arc_plc` row with `eligible` and `baseAcres` and the three constants equal to the engine constants.

**Negative regression.** No caller argument changes the constants; a base-acre crop with zero acres is not advertised as eligible.

---

## FA-04 — Medium — Document-closure marker is not year-scoped

**Where.** `src/farmbench/engine/programs.ts#programDocsClosedKey:806-811` returns `program_docs_closed:${programId}` with no year index. `tools/registry/programs.ts#close_program_documents:1978` writes that marker, and `#fsaDocumentClosureReady:826-840` accepts any matching marker regardless of year. `postFsaArcPlc:1615-1631` gates payment on `fsaDocumentClosureReady`.

**Why it matters.** Once an agent closes FSA documents in year 1, the same marker satisfies the year-2 payment gate even though year 2 has no filed acreage report or closure at all — the compliance precondition is only meaningful in its own crop year. A major compliance/partial-mechanic gap (Medium; prior finding FA-04).

**Exact fix.** Change `programDocsClosedKey(programId, yearIndex)` to append `:${yearIndex}` (mirroring `programPreapprovalKey`/`programPaidKey`), update `fsaDocumentClosureReady(applications, crop, yearIndex)` to match the year-qualified marker, pass `state.clock.yearIndex` from `#close_program_documents:1978`, and pass `clock.yearIndex` from `postFsaArcPlc:1615`. Keep the current-year acreage-report check at `tools/registry/programs.ts:1903-1977`.

**Positive regression.** Closing documents in year 1 permits the year-1 payment, then year 2 with no new filing emits `FSA_DOCUMENTS_INCOMPLETE` at day 215.

**Negative regression.** Closing again in year 2 with a fresh acreage report writes a second, year-qualified marker and permits exactly that year's payment; a replay writes no duplicate.

---

## FA-06 — Medium — FSA observation and enabling-tool gaps

**Where.** `src/farmbench/engine/observe-alerts.ts:985-1013` computes the three FSA deadlines but wraps every `dayDeadline` call in `if (apps.some(entry => entry.startsWith('arc_plc:')))` at `:998`; before enrolment no FSA deadline is published. Its day-215 row at `:1012` names `get_fsa_payment` as the enabling tool, but that tool is explicitly `payable: false` (`tools/registry/finance.ts:1825-1830,1883`) — settlement is Night-owned. (`observe.ts#get_programs:1357-1361` correctly names `close_program_documents` for its payment deadline, so the defect is in the observation rail, not the program read.) `src/farmbench/engine/observe.ts#buildObservation:4013+` has no FSA eligibility/program slice (only `deadlines: publishedDeadlines` at `:4688`).

**Why it matters.** An agent cannot see the day-30 enrolment, day-137 acreage or day-215 payment windows until it has already enrolled, and the observation rail's payment hint points at a read-only estimate rather than the actual precondition (`close_program_documents`) or the settlement authority. Hidden state and material agent friction (Medium).

**Exact fix.**
- In `observe-alerts.ts`, emit the FSA deadlines whenever any crop in `state.programs.baseAcres` has positive acres, not only after an election; keep the election-specific basis deadline conditional on an election.
- Add a bounded `fsa` slice to `buildObservation` (election per crop, `eligible`, `eligibilityReasons`, `baseAcres`, `filedAcres`, `documentsComplete`, next enabling tool) derived from `fsaEligibilityForState`, `filedAcreageFor` and `fsaPaymentReadout`, with a `basis: 'persisted-settlement-input'` marker.
- Change the observation rail's day-215 row at `observe-alerts.ts:1012` from `get_fsa_payment` to `close_program_documents` (precondition) and add a separate `settlement: 'night'` annotation pointing at `get_fsa_payment` as an estimate only. `get_programs` already names `close_program_documents` correctly; keep it aligned.

**Positive regression.** On a fresh farm with base acres and no election, `buildObservation().deadlines` contains `fsa:election`, `fsa:acreage_report` and `fsa:payment` with `enablingTool` values `apply_grant`, `file_acreage_report`, `close_program_documents`.

**Negative regression.** A farm with zero base acres publishes no FSA deadline rows, and no observation field can be altered by caller arguments.

---

## FA-05 — Low — Election crop list hard-coded

**Where.** `src/farmbench/tools/registry/programs.ts#apply_grant:1170-1176` refuses any crop not exactly `corn`, `soybean` or `winter_wheat`. `calibrated-finance.ts#FSA_CALIBRATED_REFERENCE_CENTS:278-283` also prices `oats`, and `programs.ts#fsaCropKey:130-133` canonicalises more commodities.

**Why it matters.** A base-acre crop with a published reference price cannot be elected even though the payment helpers could price it. Localized drift (Low).

**Exact fix.** Replace the hard-coded list with `Object.hasOwn(ARC_PLC_REFERENCE_CENTS, crop) && (state.programs.baseAcres[crop] ?? 0) > 0`, or share one exported `fsaEligibleCrops(state)` helper between `apply_grant`, `file_acreage_report` and `get_programs`.

**Positive regression.** `apply_grant` with `crop:'oats'` on a farm with positive oats base acres succeeds during the signup window.

**Negative regression.** A crop absent from `ARC_PLC_REFERENCE_CENTS` is refused with `VALIDATION_ERROR`.

---

## FA-07 — Low — AGI proxy falls back to cash

**Where.** `src/farmbench/engine/programs.ts#fsaEligibilityForState:1078-1081` passes `Math.max(0, state.finance.taxLastFiled?.incomeCents ?? state.finance.cashCents)`; the same proxy is duplicated in `tools/registry/programs.ts#fsaAdjustedGrossIncomeCents:461-466`.

**Why it matters.** The published AGI ceiling (90,000,000c) is enforced against a cash balance before a tax return is filed, so a cash-rich farm can be excluded for the wrong reason and an income-rich, cash-poor farm can pass. The code comment calls it a "conservative gross-income proxy" but no agent-facing readout discloses the basis. Low (localized proxy/observation drift).

**Exact fix.** Compute AGI from the tax authority (`tax.ts#stateDerivedTaxPosition`/taxable income plus published adjustments) in one shared helper used by both call sites; until then, add `agiBasis: 'cash_proxy' | 'tax_last_filed'` to `FsaPaymentReadout` and `get_programs` so the basis is visible and labelled "proxy, not filed AGI".

**Positive regression.** A farm with cash above the ceiling but computed AGI below it is eligible at enrolment and at payment.

**Negative regression.** A farm whose computed AGI exceeds the ceiling is refused with `AGI_CEILING_EXCEEDED` at both enrolment and Night, with `agiBasis:'tax_derived'`.

---

## FA-08 — Low — Generic `PROGRAM_CONFLICT` masks ineligibility reasons

**Where.** `src/farmbench/tools/registry/programs.ts#apply_grant:1256-1273`: except for `CONSERVATION_NONCOMPLIANCE`, every failed `fsaEligibility` reason maps to code `PROGRAM_CONFLICT`; the specific reasons survive only in `data.reasons`.

**Why it matters.** `PROGRAM_CONFLICT` is a real stacking-rejection code (`programStackingConflict`, `programs.ts:78-105`), so a missed enrolment deadline or an AGI failure is indistinguishable from a stacking conflict at the code level. Low (localized result-code drift).

**Exact fix.** Map `MISSED_ENROLMENT → DEADLINE_PASSED`, `MISSING_ACREAGE_REPORT → MISSING_DOCUMENT`, `NO_BASE_ACRES → VALIDATION_ERROR`, `AGI_CEILING_EXCEEDED → AGI_CEILING_EXCEEDED`, `CONSERVATION_NONCOMPLIANCE → CONSERVATION_NONCOMPLIANCE`; register any new literal in `tools/tool-codes.ts#TOOL_RESULT_CODES`.

**Positive regression.** A late signup attempt returns `DEADLINE_PASSED` with the authoritative deadline and `signupWindow` in `data`.

**Negative regression.** A genuine ARC-vs-PLC stacking conflict still returns `PROGRAM_CONFLICT` with `conflictsWith`.

---

## FA-09 — Low — Missing or zero spot price silently maximizes payment

**Where.** `src/farmbench/engine/programs.ts#postFsaArcPlc:1632-1644`: `const spot = marketPrice(market, marketCrop(crop)) ?? 0;`; PLC then uses `effectivePriceCentsPerBu: spot`, making `priceLoss = reference - 0`, and ARC uses `actualRevenueCentsPerAcre: spot * aph = 0`, making the full guarantee count as a loss (`:1687-1691`). The readout duplicates this at `fsa.ts:106-107,162-177`.

**Why it matters.** A missing market close is treated as a total crop-price collapse and pays the maximum rather than withholding with a named reason. The amount is still bounded by the 10%-of-benchmark cap and per-crop limit, and a caller cannot directly set the spot price, so this is Low rather than High.

**Exact fix.** In `postFsaArcPlc`, if `spot <= 0`, emit one `FSA_SPOT_PRICE_MISSING` notice per crop-year (id `NOTICE-FSA-SPOT-${crop}-${year}`) and `continue` before computing the payment; mirror the code in `fsaPaymentReadout` with an enabling tool `get_market_report`. Register the new code in `tool-codes.ts`.

**Positive regression.** With a positive recorded close, payment is unchanged from today's formula.

**Negative regression.** With no market close (or a zero close), no ledger entry posts and the notice names the missing price.

---

## FA-13 — Low — Replay notice can claim an unposted payment

**Where.** `src/farmbench/engine/programs.ts#postFsaArcPlc:1703-1742` calls `postLedgerEntry(..., 'fsa-arc-plc-payment:<year>:<crop>')` and then unconditionally appends an `FSA_PAYMENT` notice and pushes `fsa_paid:` into applications. `ledger.ts#postLedgerEntry:169-174` returns the ledger **unchanged** when the once key already exists.

**Why it matters.** If the ledger once key survives but the `fsa_paid:` marker is lost (partial seam persistence or hand-edited state), the replay emits a success notice and stamps the marker even though no cash moved. Low edge case, but a money-truth/observation mismatch.

**Exact fix.** Before posting, test `hasLedgerOnceKey(next.ledger, key)` (ledger.ts:272-274). If the key is already present and the `fsa_paid:` marker is absent, emit an `FSA_ALREADY_PAID` notice without any new notice or cash change, and still add the marker so the seam converges. Only append `FSA_PAYMENT` when a new posting was actually created (compare posting count or use a `posted` flag from the ledger helper).

**Positive regression.** Normal day-215 posting creates one ledger entry, one `FSA_PAYMENT` notice and the marker.

**Negative regression.** State with the ledger key but no marker produces no cash change and no `FSA_PAYMENT` notice; a second replay is a no-op.

---

## DOC-01 — Low — Stale advisory-boundary prose

**Where.** `lat.md/information-programs.md#Programs:37` groups `allocateExtendedPrograms` and `crpEnrollmentEffects` together as "published advisory helpers". In current source, `crpEnrollmentEffects` has a production, state-changing caller (`tools/registry/leases.ts#enroll_crp:2249`), while `allocateExtendedPrograms` is only exported through `public/engine.ts`/`public/engine-finance.ts` and listed in `src/farmbench/api-manifest.json` — it has no production caller.

**Why it matters.** The combined sentence materially misstates the CRP helper's liveness; the prompt's stage-6 check requires this to be flagged. Low (documentation drift only; this audit does not edit docs).

**Exact fix.** Split the sentence: "`crpEnrollmentEffects` is live through `enroll_crp`; `allocateExtendedPrograms` remains an advisory allocator with no production caller." Add a `@lat` annotation or doc check that forbids the combined claim.

**Positive regression.** A doc check passes with the two symbols attributed separately and with `leases.ts:2249` cited.

**Negative regression.** A lint that detects the combined advisory sentence fails on the old text.
