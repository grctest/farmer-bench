# Stage 5 — Clawback and NAV (`eco-carbon-cover`)

**Bottom line: PARTIAL (EC-03).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | `cancel_ecosystem_enrollment` (`programs.ts:905-914`) dispatches `action=cancel`; `ecosystemPermanenceClawback` (`ecosystem-markets.ts:590-629`) and `ecosystemPendingClawbackCents` (`:641-653`) are live helpers. |
| Reachable | PASS | Resolves record and catalog program; `NOT_FOUND`/`ALREADY_SETTLED`/`UNKNOWN_PROGRAM` guards (`:916-935`). |
| Executed | PASS | Calls `cancelEcosystemEnrollmentRecord` (`:940-945`), posts a `fines` debit / `cash` credit (`:960-985`) and reduces processor standing (`:986-995`). |
| Effective | PARTIAL | `ecosystemPermanenceClawback` debits `paid × 2` when `yearsHeld < permanenceYears` (`:599-612`); because the season program keeps `permanenceYears = 10` (EC-03), the debit does not match the advertised one-season term. |
| Observable | PASS | Response discloses `yearsHeld`, `clawbackCents`, `reason`, and standing before/after (`:996-1011`); `ecosystemPendingClawbackCents` projects liability without mutation. |
| Settled | PASS | One ledger entry per cancellation; record status set to `cancelled` and `creditsIssued` zeroed (`ecosystem-markets.ts:421-430`). |
| NAV | PASS | `ecosystemCreditsNavCents` (`ecosystem-markets.ts:390-409`) adds verified, unsettled credits net of registry fee; `scoring.ts:154` merges the bucket into detailed NAV; a cancellation zeroes `creditsIssued` so the NAV bucket drops. |
| Repeatable | NOT PROBED | A second cancel returns `ALREADY_SETTLED` by source (`:923-925`). |

**Verification deadline.** `get_programs`/observation publish dated deadlines generally (`observe.ts:1313-1329` for FSA); no ecosystem-specific clawback deadline is published for this entity — recorded as an observability limitation, not a separate severity finding because `ecosystemPendingClawbackCents` exists for projection.

Runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **clawback nav**, the current source is fully functional at the source-wiring level: `engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState/#ecosystemEvidenceValid/#ecosystemCreditsNavCents`, `engine/certifications.ts#certificationHabitatWorkRecorded`, `tools/registry/advanced-systems.ts`, `engine/scoring.ts#computeNav`. The entity-level caveat (EC-01 (No one-enrollment-per-field/season dedupe) EC-02 (No cross-program acre-year stacking gate) EC-03 (Short-term term keeps catalog 10-year permanence)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
