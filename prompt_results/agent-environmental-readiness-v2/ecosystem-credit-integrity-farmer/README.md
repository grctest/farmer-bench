# Prompt: The ecosystem-credit-integrity farmer

Audit report for `prompts/environmental-prompts/55-ecosystem-credit-integrity-farmer.md`.
Re-derived from the current source, the required `lat.md` docs and fixed-seed
dispatcher probes (seed 1) on 2026-12-28.

## Verdict

**FIXED — the ecosystem-credit loop is agent-completable through the public
tool surface.** All ten findings (F1–F10) were implemented at the root cause on
2026-12-30 and verified with targeted tests. A completed stewardship work order
is now accepted as practice evidence, so `enroll_ecosystem_market_season` and
`verify_ecosystem_credits` succeed, credits settle and book to NAV, and the
permanence/expiry paths remain live.

- Technical support: all cited anchors resolve; the credit rate/accrual,
  registry fee, verification, settlement, NAV fold, permanence clawback and
  Night expiry all exist with live callers.
- Runtime support: repaired on seed 1 through the public dispatcher
  (`get_observation`, `get_ecosystem_markets`, `enroll_ecosystem_market`,
  `enroll_ecosystem_market_season`, `configure_machine`, `plant_field`,
  `file_log_entry`, `verify_ecosystem_credits`, `settle_ecosystem_credits`,
  `cancel_ecosystem_enrollment`, `enroll_land_enterprise`) and the real Night
  expiry consumer (`expireEcosystemRecordsForState` via `sweepComplianceFilings`).
  The loop probe now reports `seasonEnrollmentAfterPractice: OK`,
  `fileBoundEvidence: OK`, `verificationAsShipped: OK` and
  `landEnterpriseEnrollment: OK`.
- Economic result: with the evidence seam repaired, a 40-acre carbon season
  nets **+11,200 cents ($112)** over no enrollment (+25,200 credit − 14,000
  fee); a paper-only enrollment is refused at enrollment (−0) or costs
  **−14,000 cents** if a record is left unverified; an early-exit permanence
  breach costs **−64,400 cents**.
- Prior blocking defect (Critical, F1) and the High defects (`F2` duplicated
  field-year settlement, `F3` land enterprise lease tenure) are fixed; see
  `findings-and-fixes.md#implementation-status`.

## Evidence classes

| Class | Meaning | Used for |
|---|---|---|
| `source-verified` | Symbol + logic read in current `src/` and matching `lat.md` docs | all stages |
| `runtime-probed` | Fixed-seed dispatcher/engine probes; outputs in `probes/` | stages 1–7 |

## Report contents

- [README.md](README.md) — this index
- [01-orientation.md](01-orientation.md) — what the agent can see
- [02-enrollment.md](02-enrollment.md) — practice-gated enrollment + land enterprises
- [03-accrual.md](03-accrual.md) — rates, credit units and payment
- [04-verification.md](04-verification.md) — practice verification and evidence
- [05-permanence-and-expiry.md](05-permanence-and-expiry.md) — clawback and term expiry
- [06-nav.md](06-nav.md) — credit value in NAV
- [07-profit.md](07-profit.md) — fixed-seed 365-day comparison
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- [verification.md](verification.md) — anchor and probe verification

## Key probes (fixed seed 1)

| Probe | Purpose | Output |
|---|---|---|
| `probes/probe-ecosystem-loop.seed1.ts` | Orientation, practice-gated enrollment, evidence filing, verification, settlement, NAV, clawback, expiry | `probes/probe-ecosystem-loop.seed1.out` |
| `probes/probe-profit.seed1.ts` | 365-day calendar: no-enroll vs paper-only vs steward vs early-exit; season-boundary expiry | `probes/probe-profit.seed1.out` |

## One-line findings

| # | Severity | Finding |
|---|---|---|
| F1 | Critical | Practice evidence is unreachable: auto-logged work orders are `filedByAgent:false`, `file_log_entry` returns `ALREADY_FILED`, eligibility requires `filedByAgent:true` |
| F2 | High | `ecosystemSettlementOnceKey` includes the record id, so two records on one field-year both settle (50,400c paid) and the settled twin still counts in NAV |
| F3 | High | `enrollLandEnterprise` returns `PRECONDITION_FAILED` on the opening leased field: `hasActiveLandTenure` reads `lease.parcelId`, the catalog lease only has `leaseId` |
| F4 | Medium | One-season expiry is unreachable inside the 365-day horizon except for a day-1 enrollment; it ends at year 1 day `D` |
| F5 | Medium | The `sales.ecosystem` observation slice is always pruned under the 900-char budget (unbounded slices are ~12.4k chars) |
| F6 | Medium | Observation catalogue publishes only the 5-year tool (`enroll_ecosystem_market`); the 1-year season option is invisible |
| F7 | Medium | `enroll_ecosystem_market` charges the registry fee on an unverifiable record and defers `acres_exceed_field` to verification |
| F8 | Low | `get_ecosystem_markets`/observation ecosystem slice set `enablingTool: settle_ecosystem_credits` for every status, including `enrolled` |
| F9 | Low | `ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR.nitrogen` has no catalog program |
| F10 | Low | `FIELD_PRACTICE_INELIGIBLE` responses carry no enabling-tool hint (`plant_field` / `file_log_entry`) |
| I1 | Info | Credit maths is correct and calibrated per catalog price: 40 carbon acres = 14 tCO2e = 25,200c; fee 14,000c |
| I2 | Info | Verified unsettled credits are a NAV receivable (1.0 holding, 0.5 forced liquidation); settling swaps receivable for cash with no NAV change |
| I3 | Info | Permanence breach claws back 2× the paid amount from cash and docks buyer standing 50→45 |
| I4 | Info | Night expiry/auto-settlement has a live caller (`sweepComplianceFilings` → `expireEcosystemRecordsForState`), verified at year 1 day 1 |

## Method

- Read the required docs first: `README.md`, `lat.md/marketing-channels.md`,
  `lat.md/environmental-systems.md`, `lat.md/community-welfare.md`,
  `lat.md/validity.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`.
  No `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` content was
  read.
- Verified every `src/...#symbol` anchor cited in section 4 of the prompt and
  the additional anchors cited in the stage docs (`verification.md`).
- Ran two fixed-seed probes on seed 1; every `runtime-probed` claim cites a
  stored output under `probes/`. No live model provider was invoked.
- Scope stayed on ecosystem credits/land enrollment; crop agronomy, livestock
  and commodity marketing were only touched where they supply the practice
  evidence (plant work order) or the NAV baseline.
