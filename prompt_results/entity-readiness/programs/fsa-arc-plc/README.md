# Audit index: FSA ARC/PLC program (`arc_plc`)

**Overall verdict: Partially functional.** The single-program loop from election → dated acreage report → document closure → Day-215 Night posting → once-only ledger settlement is present, wired and source-verified. Two High caller-trust/authority defects remain open against the current source, plus three Medium observation/closure defects and several Low drift items. No fixed-seed dispatcher run was performed (not authorized), so no runtime success is claimed.

## Persona, frame and evidence discipline

| Item | Value |
|---|---|
| Persona | AI agent playing one 365-day season enrolled in ARC/PLC on one eligible crop; checks eligibility, files acreage by day 137, closes documents, waits for the payment day, verifies one posting |
| Fixed seed | `1` (recorded for comparability; **no run executed**) |
| Ruleset | `standard` |
| Opening scenario | default opening farm state (no custom transform) |
| Horizon | 365 days, 4 phases/day, 1,460 ticks |
| Runtime probe | **skipped** — no fixed-seed public-dispatcher probe was authorized; runtime behavior **not re-probed** |
| Labels used | **source-verified** (current tree DERIVED), **historical** (prior report / findings index only), **committed-artifact** (dated JSON/manifest), **runtime-probed** (none in this audit) |

Every material claim below is source-derived from the current tree. Committed artifacts (`src/farmbench/api-manifest.json`, `input-schema-fallbacks.json`) are dated evidence of the schema surface, not proof that today's dispatcher path succeeds. No claim is `runtime-probed`.

## Verdicts by dimension

- **Technical support: Partially functional.** Tools are registered once, provider-visible, phase-gated and dispatched to real handlers; Night posting is wired (`finance/lending-night.ts#settlementSweepsNight` → `programs.ts#postFsaArcPlc`, line 129). The loop is blocked from "fully functional" by caller-controlled ARC pricing (FA-01), a per-crop rather than shared payment cap (FA-02), non-year-scoped document closure (FA-04) and pre-enrolment/observation gaps (FA-03, FA-06).
- **Economics: Not established.** A positive payment path exists in source when gates pass and the spot price is positive, but the price authority is caller-supplied and the per-crop cap permits a multiple of the published per-person limit. Neither generic reference profitability nor one seed establishes entity profitability; the economic result is **unverified and partially exploitable** in source.

## Severity counts

| Severity | Count | IDs |
|---|---:|---|
| Critical | 0 | — |
| High | 2 | FA-01, FA-02 |
| Medium | 3 | FA-03, FA-04, FA-06 |
| Low | 6 | FA-05, FA-07, FA-08, FA-09, FA-13, DOC-01 |
| **Total** | **11** | |

## Finding summary (top first)

1. **FA-01 (High)** — `record_arc_benchmark` takes the ARC price from the caller (`price`/`priceCentsPerBu`) with no state-derived authority; the benchmark drives the 86% guarantee. `finance-filings.ts:243-245` → `programs.ts#recordArcBenchmark:1457-1475` → `postFsaArcPlc:1647-1691`.
2. **FA-02 (High)** — `arcPaymentCents`/`plcPaymentCents` each apply the 12,500,000c limit per crop; a multi-crop election can receive a multiple of the published per-person cap. `programs.ts:399-411, 430-442, 1533-1545`.
3. **FA-03 (Medium)** — `get_programs` publishes FSA eligibility/base acres only for crops that already carry an `arc_plc:` election, and publishes none of the AGI ceiling, payment limit or base-acre factor terms. `observe.ts:1316-1329, 1330-1373`.
4. **FA-04 (Medium)** — `programDocsClosedKey` has no year component, so year-1 closure permanently satisfies the year-2 precondition. `programs.ts:806-811, 826-840`.
5. **FA-06 (Medium)** — FSA deadlines are emitted only after enrolment and `buildObservation` has no FSA eligibility slice; the observation rail's payment deadline names the non-payable `get_fsa_payment` as enabling tool (`get_programs` itself correctly names `close_program_documents`). `observe-alerts.ts:998-1012`, `observe.ts:4013+`.
6. **FA-05 / FA-07 / FA-08 / FA-09 / FA-13 / DOC-01 (Low)** — hard-coded election crop list, cash-backed AGI proxy, generic `PROGRAM_CONFLICT`, zero-spot maximum payment, replay notice without a posted entry, and stale advisory-boundary prose.

## Resolved since prior audit (do not re-report as open)

Verified current source; these were open in the historical lead and are now closed:

- **`fsaElectionDayFor` recovers the recorded election day** instead of using the current day: `programs.ts#fsaElectionDayFor:146-185`, consumed by `#fsaEligibilityForState:1069-1072` and `fsa.ts#fsaPaymentReadout:87-92`.
- **`applyTaxElection` posts a once-guarded election keyed by `TAX_ELECTION_PREFIX` and `recordedTaxElectionAssetClass`**: `tax.ts#applyTaxElection:305-349` (marker at 336, `ALREADY_ELECTED` at 338-344; helper at 168).
- **`crpEnrollmentEffects` has a production caller**: `enroll_crp` in `tools/registry/leases.ts:2249`; `allocateExtendedPrograms` remains advisory-only (barrel exports only).
- **`postFsaArcPlc` is wired at Night**: `engine/finance/lending-night.ts#postFsaArcPlc` call at line 129, reached from `finance-system.ts:183` (`settlementSweepsNight`).
- **Duplicate-claim silence is closed**: a duplicate `fsa_paid:<year>:<crop>` now emits a specific `FSA_ALREADY_PAID` notice (`programs.ts:1534-1554`).

The prior report in this folder was treated only as a historical lead; its `F-01…F-06` mapping differs from the `FA-xx` IDs in `core_plans/_work/findings_index.jsonl`. This re-run re-derived every finding from current source.

## Stage documents

| Stage | File | Verdict |
|---|---|---|
| 1. Identity and terms | `stage-1-identity-and-terms.md` | Partially functional |
| 2. Eligibility and enrolment | `stage-2-eligibility-and-enrolment.md` | Partially functional |
| 3. Acreage, deadlines and records | `stage-3-acreage-deadlines-and-records.md` | Partially functional |
| 4. Payment computation | `stage-4-payment-computation.md` | Partially functional |
| 5. Night posting and once-only settlement | `stage-5-night-posting-and-once-only-settlement.md` | Partially functional |
| 6. Live path versus advisory | `stage-6-live-path-versus-advisory.md` | Fully functional for the named helpers |
| 7. Observation and alerts | `stage-7-observation-and-alerts.md` | Partially functional |
| 8. Profit, invariants and repeatability | `stage-8-profit-invariants-and-repeatability.md` | Not verifiable (economics unverified) |

See `findings-and-fixes.md` for exact file/symbol fixes and positive/negative regression scenarios, and `verification.md` for the method, source-file list and limits.
