# `eco-biodiversity` program entity audit — single-program readiness

- Prompt: `prompts/plan-prompt/program-05-eco-biodiversity.md`.
- Entity: the catalog program row `eco-biodiversity` — practice `habitat_strip`, measurement `remote_sensing`, third-party verification, unit `habitat-acre-year`, 5 contract years, 5 permanence years, 400¢/acre registry fee, 2,200¢ per credit (`src/farmbench/catalog/data/ecosystem-markets/programs.json:41-57`).
- Evidence frame: fixed seed **1**, ruleset **`realism_v1`** (the sole published ruleset; the earlier report in this folder called it "standard"), default opening scenario, **365-day / 4-phase / 1,460-tick** horizon. This frame is recorded for reproducibility only — **no run was executed** and no seed-1 (or reference-artifact) profitability is assumed.
- Runtime probe: **skipped**. The operator did not authorize a fixed-seed dispatcher probe, so runtime behavior was **not re-probed**; all current findings rest on static file/symbol evidence. No `bun test`, no full check chain, no live model provider.
- Claim labels: **source-verified** for every current statement; **historical** only for the earlier F-01..F-08 report in this folder and the EB-xx caveats quoted in the prompt. No **runtime-probed** or **committed-artifact** claim is made.

## Overall verdict

**Partially functional.**

- **Technical support:** the shared ecosystem loop is live and state-bound — catalog row lookup, exact-practice eligibility, fee posting, field/operations-log evidence, one-year credit issuance, catalog-priced settlement, a field-year once-key, permanence clawback and Night expiry are all wired from registered tools into engine mutation, ledger, observation and invariants. Four advertised mechanics are defective (remote-sensing evidence is advisory, the in-season enrollment tool converts the 5-year contract **and** 5-year permanence to 1 year, the same habitat record can also satisfy pollinator certification, and stacking guards key on start year only). No current Critical corruption path or money-mint was found in source.
- **Economic result:** **not established** (source-only). The arithmetic is 1 acre × rate 1 `habitat-acre-year`/acre-year × 2,200¢ = 2,200¢ gross against a 400¢ registry fee, with a 2× (4,400¢) permanence clawback on an early exit — a projection, not a run result. A full 365-day terminal-state run was not re-executed.

## Stage verdicts

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Catalog identity | **Fully functional** | [stage-1-catalog-identity.md](stage-1-catalog-identity.md) |
| 2 | Eligibility | **Fully functional** | [stage-2-eligibility.md](stage-2-eligibility.md) |
| 3 | Enrollment | **Partially functional** | [stage-3-enrollment.md](stage-3-enrollment.md) |
| 4 | Evidence authority | **Partially functional** | [stage-4-evidence-authority.md](stage-4-evidence-authority.md) |
| 5 | Payment, permanence and stacking | **Partially functional** | [stage-5-payment-permanence-and-stacking.md](stage-5-payment-permanence-and-stacking.md) |

## Findings summary

Open: **Critical 0 · High 3 · Medium 3 · Low 1** (7 open findings). Full detail, exact fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).

- High: F-01 five-year term/permanence converted to one year; F-03 remote-sensing evidence advisory, not a gate; F-07 one habitat acre backs both certification and a biodiversity credit.
- Medium: F-05 caller-declared measurement uncertainty; F-06 overlapping records / no duplicate or stacking guard on the full enrollment tool; F-08 NAV subtracts the registry fee twice.
- Low: F-10 `habitat_strip` requires a filed `terminate` action, which is semantically at odds with a standing five-year habitat strip.

## Resolved since prior audit

Re-verified in current source; **not re-reported as open** (the prompt's post-remediation note and the earlier F-/EB-xx caveats are historical leads only):

- **Duplicate caller record id crashing the next invariant sweep** (prior F-02): both enrollment tools now allocate the id engine-side through `allocateEcosystemRecordId` (`ecosystem-markets.ts:50-69`); a caller `recordId` is echoed in `ignoredArgs` (`advanced-systems.ts:2186-2188`, `programs.ts:1704-1706`). `assertEcosystemMarkets` rejects duplicate ids (`invariants-advanced-systems.ts:1009-1035`). Resolved.
- **Record-status gate** (prompt EB-04 / prior F-04): `verifyEcosystemCreditsFromState` (`:646-656`), `verifyEcosystemCreditsForYear` (`:538-544`) and `verifyEcosystemCredits` (`:478-484`) all refuse cancelled/expired/rejected records; `settle_ecosystem_credits` refuses non-verified and settled records (`advanced-systems.ts:2311-2316`). Resolved.
- **Same acre-year paid twice through two records** (prompt EB-01 / prior F-06): `ecosystemSettlementOnceKey` now keys on `fieldId:yearIndex` (`:457-472`), and both the explicit settle tool and the Night auto-settlement check `hasLedgerOnceKey` before posting (`advanced-systems.ts:2347-2350`; `ecosystem-markets.ts:868-869`). Resolved — a distinct *overlap* defect remains as F-06.
- **Hand-built flags and caller prices** (prompt note): `practiceVerified` is hard-coded `true` in the verify handler and is not a caller argument; `loggedActions` must match agent-filed operations-log rows on the field (`ecosystem-markets.ts:237-263`, `:664-671`); payment comes from the catalog price via `ecosystemCreditPaymentCents` (`:931-939`), not a caller price. Resolved.
- **Habitat evidence bound to state** (prompt note): `certificationHabitatWorkRecorded` and `certificationLowDriftTicketRecorded` read persisted records/work (`certifications.ts:399-433`). Resolved as a *forgery* gap; the separate double-use gap remains F-07.
- Out-of-entity items named in the prompt's resolved list (FSA election-day recovery via `fsaElectionDayFor`/`applyTaxElection`, and CRP Night cash under the calibrated band) were not re-audited here; they do not gate this entity.

## Index

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
