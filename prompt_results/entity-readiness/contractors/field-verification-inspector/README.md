# Field verification inspector (`field_verification_inspector`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-20-field-verification-inspector.md`
Evidence base: **source-verified** only; no runtime probe, no test suite, no live provider. Declared evidence configuration: seed `20260101`, ruleset `realism_v1`, default opening farm, 365-day horizon. Not executed.

## Overall verdict

**Partially functional (technical).** The verification service exists and is consequential: `verify_field` grades persisted work-order effect data against combine/sprayer bounds, planter depth and skill; findings price rework and downstream costs; `verify_ecosystem_credits` requires agent-filed operations-log evidence; and a clean-audit credit can post to the ledger. The gaps are a dead `calibration_check` kind (VER-01), an unrecoverable ISSUE state (VER-02), per-day rather than per-work idempotency (VER-03), and a once-per-run credit (VER-04).

**Economic result: not established.** The 5,000c credit and rework costs were not measured across a fixed-seed season.

There is no named inspector person or bookable capacity: audits are synthetic work orders and seeded checks. That is a discovery gap in provider identity, not a broken mechanic.

## Stage matrix

| # | Stage | Verdict | Key evidence |
|---|---|---|---|
| 1 | Identity, service ID, discovery | Partially functional | `verify_field` (`registry/scheduler.ts:603`) and `verify_ecosystem_credits` (`registry/advanced-systems.ts:2052`) once each; eight kinds in the schema enum |
| 2 | Does vs records | Partially functional | `evaluateVerificationCheck` computes outcomes; downstream pricing is real; credit blocked by VER-02 |
| 3 | Best time to engage | Functional | condition/skill/moisture gates readable; readings from state |
| 4 | Worst time and gate consequences | Functional | no backdating; effect data persisted; wet grain and low skill fail |
| 5 | Booking, lead time, capacity | Partially functional | per-day idempotency (VER-03); synthetic STANDALONE-AUDIT resource |
| 6 | Pricing and reputation | Partially functional | 5,000c gated on all clean; not caller-adjustable; VER-02 blocks recovery |
| 7 | Service quality and gates | Partially functional | bounds wired; `calibration_check` never detects overdue (VER-01); ecosystem evidence gate real |
| 8 | Cancellation, penalties, failure | Partially functional | specific codes; no in-year rework-completion path |
| 9 | Interactions | Functional | reads work-order effects, bin moisture, ration records; binds no biological work |
| 10 | Settlement, ledger, NAV | Partially functional | credit posts once via `postLedgerEntry`; once per run not per year (VER-04) |
| 11 | Standing and reputation | Functional (neutral, documented) | no reputation band in the verification path |
| 12 | Profit and repeatability | Not established | no fixed-seed run |
| 13 | Invariants and durability | Partially functional | no dedicated verification invariant; state persists; year semantics inconsistent |

## Findings summary

| ID | Severity | Title |
|---|---|---|
| VER-01 | High | `calibration_check` can never detect an overdue calibration |
| VER-02 | High | An ISSUE_FOUND can never be cleared in-year: `reworkComplete` has no writer |
| VER-03 | Medium | Verification idempotency is per-day, so repeat checks re-price the same issue |
| VER-04 | Low | Clean-audit credit is once per run, not once per year |
| VER-05 | Low | Rework hours are a flat 1 for any issue |
| VER-06 | Low | Standalone audits fabricate a `STANDALONE-AUDIT` capacity bypass with no inspector identity |
| VER-07 | Low | No dedicated verification invariant |

Full detail: `findings-and-fixes.md`.

## Evidence legend

- **source-verified** - read from current source in this workspace.
- **committed-artifact** - a checked-in document or baseline, not current behaviour by itself.
- **runtime-probed** - an authorized dispatcher run; **none in this audit**.
- **historical** - an older report or prompt premise; used only as a pointer.

## Files

`README.md` (index), `stage-01-identity-discovery.md` ... `stage-13-invariants-durability.md`, `findings-and-fixes.md`, `verification.md`.
