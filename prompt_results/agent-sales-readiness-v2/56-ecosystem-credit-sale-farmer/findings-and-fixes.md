# Findings and fixes - 56 ecosystem-credit-sale farmer

Ranked Critical / High / Medium / Low. No Critical findings.

Enhancement pass (source re-verification only, no runtime probe): every finding below was re-derived from current source. Dispositions are listed in the summary at the end.

Fix assessment: F56-1's fix is valid (one persisted-quote authority for every path); F56-2 to F56-5 are valid as written; NEW-01's fix is valid and reuses the existing `ecosystemYearsHeld` helper.

## Medium

### F56-1 (Medium, corrected: incomplete scope) - Two automatic settlement paths use different valuation authorities

- **Severity:** Medium
- **Evidence class:** source-verified
- **Evidence:** path A settles from `settlementQuoteCents` (`engine/ecosystem-markets.ts:690-707`); path B recomputes `ecosystemCreditPaymentCents` from the programme (`engine/financial-lifecycle.ts:253-278`). Both are Night-driven (`compliance.ts:321`; `financial-lifecycle.ts:242-325`).
- **Why it matters:** the same record can be worth different amounts depending on which sweep reaches it first. Dedupe by note prevents double payment but not inconsistent payment.
- **Exact fix:** make one authority (persisted quote) used by all settlement paths, or delete path B's settlement leg and let it only expire.
- **Positive regression:** run both sweeps in either order on one record and assert the posted amount equals the recorded quote once.
- **Negative regression:** a settled record is never paid again by the other sweep.
- Correction: the split is not only between two automatic paths. The **manual** `settle_ecosystem_credits` tool also recomputes `ecosystemCreditPaymentCents(program, creditsIssued)` (`src/farmbench/tools/registry/advanced-systems.ts:1821-1824`), so there are three settlement paths and two authorities: persisted quote (path A) versus recomputed programme price (path B and manual). The dedupe claim is confirmed: path A checks `ecosystemCreditsSettled` (`engine/ecosystem-markets.ts:359-365, 683-687`), path B and the manual tool check `note === 'credits settled'` (`engine/financial-lifecycle.ts:249-252`; `advanced-systems.ts:1807-1809`).

### F56-2 - Sales observation hides payment terms and evidence

- **Severity:** Medium
- **Evidence class:** source-verified
- **Evidence:** `engine/observe-views.ts:1287-1288` sets `settlementQuoteCents: 0` and `evidenceLogged: 0` for every record, although the record carries real `settlementQuoteCents` and evidence.
- **Why it matters:** the agent cannot compare the credit quote or see whether evidence is logged before deciding to sell, verify or wait.
- **Exact fix:** publish `record.settlementQuoteCents ?? 0` and a real evidence count (e.g. logged operations linked to the field).
- **Positive regression:** a verified record shows its actual quote in the slice.
- **Negative regression:** an unverified record shows 0 quote and is not marketed as sellable.
- Re-verified: `src/farmbench/engine/observe-views.ts:1280-1298` still hardcodes both fields to 0 and advertises `enablingTool: 'settle_ecosystem_credits'` for every record, including unverified ones.

## Low

### F56-3 - Prompt premise "no scored NAV bucket" is stale

- **Severity:** Low
- **Evidence class:** source-verified
- **Evidence:** `ecosystemCreditsNavCents` is folded into scoring with a 0.5 haircut bucket (`engine/scoring.ts:151-172, 814-815, 843, 1135`).
- **Why it matters:** an audit premised on invisibility would wrongly report a dead end.
- **Exact fix:** update the prompt/design assumption; no source change.
- **Positive regression:** a verified unsettled credit changes NAV.
- **Negative regression:** a settled credit does not.
- Re-verified: `defaultEcosystemCreditsCents` (`src/farmbench/engine/scoring.ts:151-172`) reads `ecosystemCreditsNavCents` and the `ecosystemCredits`/`ecosystemCreditsNavCents` haircut entries are 0.5 (`:814-815`).

### F56-4 - `verifyEcosystemCredits` is not the live tool path

- **Severity:** Low
- **Evidence class:** source-verified
- **Evidence:** the live tool calls `verifyEcosystemCreditsFromState` (`tools/registry/advanced-systems.ts:1751`); the bare `verifyEcosystemCredits` is called only by the scripted runner (`runner/scripted.ts:1075`) and internally by `verifyEcosystemCreditsForYear` (`engine/ecosystem-markets.ts:469`).
- **Why it matters:** the prompt names a helper that is not the dispatcher entry point; a naive trace could miss the real authority chain.
- **Exact fix:** document the chain FromState -> ForYear -> verify in `lat.md`.
- **Positive regression:** n/a (documentation only).
- **Negative regression:** n/a.
- Re-verified: `src/farmbench/tools/registry/advanced-systems.ts:1751` and `src/farmbench/runner/scripted.ts:1075`.

### F56-5 - Manual settlement stamps only the note, not the settled year/day

- **Severity:** Low
- **Evidence class:** source-verified
- **Evidence:** manual settle sets `note: 'credits settled'` (`tools/registry/advanced-systems.ts:1845`) while auto path A also sets `settledYearIndex`/`settledDay` (`engine/ecosystem-markets.ts:722-727`).
- **Why it matters:** dedupe relies on a string note for the manual path; two records with the same note convention but different settlement provenance are harder to audit.
- **Exact fix:** set the settled year/day stamps in the manual tool too.
- **Positive regression:** manual settle writes both stamps.
- **Negative regression:** a retry still returns `ALREADY_SETTLED`.
- Re-verified: `src/farmbench/tools/registry/advanced-systems.ts:1845` still writes only the note; `ecosystemCreditsSettled` accepts either the stamps or the note (`src/farmbench/engine/ecosystem-markets.ts:359-365`).

## New findings (enhancement pass)

### NEW-01 (Medium) - Cancellation charges a different clawback than the published pending-clawback projection

- **Severity:** Medium
- **Evidence class:** source-verified
- **Evidence:** `cancel_ecosystem_enrollment` computes `yearsHeld = max(0, clock.yearIndex - record.startedYearIndex)` (`src/farmbench/tools/registry/programs.ts:1208-1211`), ignoring the day of year. The projection the agent can read, `ecosystemPendingClawbackCents` (published as `pendingClawbackCents` by `get_ecosystem_markets`, `src/farmbench/tools/registry/advanced-systems.ts:273-277`), uses `ecosystemYearsHeld`, which subtracts one year when `clock.day < record.startedDay` (`src/farmbench/engine/ecosystem-markets.ts:825-847`). A permanence breach pays `paid * 2` (`:793-805`).
- **Why it matters:** between day 1 and the contract anniversary day, the projection can report a 2x clawback while the cancel tool sees one more whole year and charges nothing (or a different reversal). The agent's decision to cancel or hold is made on a number that is not the number it will be charged.
- **Exact fix:** export and use `ecosystemYearsHeld` in the cancel tool (or have the tool call `ecosystemPermanenceClawback` directly) so projection and charge share one year-count authority.
- **Positive regression:** cancel on the day before the anniversary; the clawbackCents returned equals `ecosystemPendingClawbackCents` computed immediately before.
- **Negative regression:** cancel after the anniversary still charges once and the record is not cancelled twice; a non-breaching cancel with `reversalPct: 0` charges zero.

## Enhancement pass summary

| ID | Disposition | Note |
| --- | --- | --- |
| F56-1 | Corrected | Medium; three settlement paths, two authorities (quote vs recomputed), not only the two auto paths |
| F56-2 | Confirmed | Medium; observation slice still hardcodes quote/evidence to 0 |
| F56-3 | Confirmed | Low; scored NAV bucket exists |
| F56-4 | Confirmed | Low; live chain is FromState -> ForYear -> verify |
| F56-5 | Confirmed | Low; manual settle stamps only the note |
| NEW-01 | New | Medium; cancel-tool yearsHeld disagrees with the pending-clawback projection at the anniversary boundary |

Counts: confirmed 4 / corrected 1 / invalidated 0 / new 1. No finding was invalidated; none was runtime-probed (runtime not re-probed).

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-ECO-CLAWBACK` - Eco clawback caps at cash, accrues payable, day-adjusted years-held. Source: `engine/ecosystem-markets.ts; tools/registry/programs.ts; engine/land-enterprises.ts`. Test: `tests/unit/engine/enh-eco-clawback.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
