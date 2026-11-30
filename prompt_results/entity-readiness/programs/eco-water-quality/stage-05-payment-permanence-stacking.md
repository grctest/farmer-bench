# Stage 5 — Payment, permanence and stacking (`eco-water-quality`)

**Bottom line: PARTIAL (EW-01, EW-04).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | `settle_ecosystem_credits` (`advanced-systems.ts:1749-1829`), `cancel_ecosystem_enrollment` (`programs.ts:905-1015`), Night expiry settlement (`ecosystem-markets.ts:477-564` via `compliance.ts:250`). |
| Reachable | PASS | Settlement requires `verified` and no `credits settled` note; cancellation requires a live record. |
| Executed | PASS | Balanced ledger postings; cancellation posts `fines`/`cash` clawback and stands hit (`programs.ts:960-995`). |
| Effective | PARTIAL | Payment = `credits × 900¢` from catalog (`advanced-systems.ts:1783-1786`), no caller price. Clawback = `paid × 2` inside the (mis-matched) permanence term (EW-04). Stacking conflict is absent (EW-01): `programStackingConflict` has no ecosystem ids (`engine/programs.ts:90-100`) and no ecosystem caller. |
| Observable | PASS | `paymentCents`, `clawbackCents`, `reason`, standing deltas returned; pending clawback projected by `ecosystemPendingClawbackCents` (`ecosystem-markets.ts:641-653`). |
| Settled | PASS | Note-based once-guard shared by manual and Night paths (`advanced-systems.ts:1769-1771`; `ecosystem-markets.ts:493-499,533`). |
| Repeatable | NOT PROBED | Second cancel returns `ALREADY_SETTLED` by source. |

**Own unit.** The catalog publishes `credit_unit: "lb-N-reduced"` and the engine computes credits at 12 per acre-year (`ecosystem-markets.ts:26-33`), net of measurement uncertainty (`:111-131`). No caller price or unit override reaches settlement.

Runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **payment permanence stacking**, the current source is partially functional: `engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState/#ecosystemEvidenceValid/#ecosystemCreditsNavCents`, `engine/certifications.ts#certificationHabitatWorkRecorded`, `tools/registry/advanced-systems.ts`, `engine/scoring.ts#computeNav`. The open item on this stage is EW-01 (No acre-year stacking gate for ecosystem credits) EW-02 (No one-enrollment-per-field/season dedupe) EW-03 (`soil_test` measurement is not backed by a soil-test record) EW-04 (Season term keeps catalog 3-year permanence). No runtime provider or full test suite was run.
