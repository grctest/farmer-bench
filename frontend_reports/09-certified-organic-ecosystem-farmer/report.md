# The certified-organic + ecosystem-services farmer

## Verdict
**Playable with manual fallback.** Certification, records and program filing are reachable by tool name in Manual, but there is no compliance dashboard and ecosystem verification/settlement requires record ids the UI cannot stage.

## Player loop
Choose a certifiable enterprise, apply for certification, log practices and file records, pass an audit, sell a certified crop at a premium, enroll eligible practices in ecosystem markets, verify and settle credits, apply for compatible government programs, track deadlines and clawbacks, and reconcile fees, premiums and payments to NAV.

## Required actions
- Orientation: `get_certifications`, `get_records_status`, `get_ecosystem_markets`, `get_upcoming_obligations`, `get_observation`, `get_profit_levers`.
- Certification: `apply_certification`, `log_certification_record`, audit (Night), `certificationPremiumPct` by sale.
- Records: `file_log_entry`, `get_records_status`.
- Certified sale: `sell_spot`, `sell_direct`, `settle_elevator`, contract outlets.
- Ecosystem credits: `enroll_ecosystem_market`, `enroll_ecosystem_market_season`, `verify_ecosystem_credits`, `settle_ecosystem_credits`, `cancel_ecosystem_enrollment`.
- Programs and filings: `apply_grant`, `file_acreage_report`, `close_program_documents`, `get_programs`, `get_fsa_payment`.
- Clock: `end_phase`, `advance_one_day`.

## UX coverage
Manual is the full tool browser; entity pickers exist only for the eight `TurnContext` lists (`observation.ts:193-212`). Fields are covered; certification, ecosystem and program records are not. The AI cockpit only launches a separate benchmark job.

| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Certification / records / ecosystem / obligations orientation | No | Yes - read tools output to Inbox | Logs only | No compliance card |
| Apply for certification / log record | No | Partial - field is covered; certification has no picker and may only be typable via a non-id alias | No | No transition countdown or eligibility checklist |
| File log entry / record coverage | No | Yes | No | No record-gap view |
| Certified sale / premium | Partial - Sell product | Yes - engine applies premium; contract ids hidden | Generic job only | Premium and missing-record warnings not shown before sale |
| Enroll ecosystem market | No | Yes - field picker works; practice typed | No | No stacking-conflict preview |
| Verify / settle credits | No | No - `recordId` is required but has no entity list; staging is blocked | No | Credit income cannot be completed |
| Cancel enrollment | No | Partial - record id hidden | No | No clawback view |
| Apply grant / acreage report / close documents | No | Partial - document ids hidden | No | No obligation list |
| Advance | Yes | Yes | Yes | None |

## Critical gaps
- `verify_ecosystem_credits` and `settle_ecosystem_credits` require `recordId`; it is an entity key with no entity list in `TurnContext`, so the required field is rendered as manual text but the Stage button is blocked by `missingRequired` (`tool-schema.ts:63-73`). Enrollment ids are only visible in raw Inbox output.
- No certification or records surface: transition days, unreachable-this-run flags, record gaps, audit status and suspension are only in tool output.
- No ecosystem credit card: enrollment status, pending clawback, expiry and NAV carry are invisible.
- Guided has no certification, records, ecosystem or program actions; only generic crop chores exist.
- No premium indicator at sale and no checklist of missing records, so a reduced premium is discovered after the fact.
- Program document ids are hidden, so `close_program_documents` cannot be targeted after a grant application.
- No seed/opening-scenario selection.

## Recommended UX
- Add a **Compliance & credits** card: certification status and transition countdown, record coverage, audit checklist, ecosystem enrollments with Verify and Settle buttons, program obligations and deadlines.
- Add certification, enrollment and document ids to `TurnContext` as entity options.
- Add Guided actions: Apply certification, Log record, File log entry, Enroll ecosystem, Verify credits, Settle credits, Apply grant.
- Show a sale preview with certification premium and missing-record warnings.
- Surface stacking conflicts before enrollment and clawback exposure on the enrollment row.
- Wire the Shop and add seed/opening-scenario controls.

## Priority
P2 - certification and records work, but credit settlement is blocked and nothing is visible without reading raw output.

## Acceptance script
1. Start a fixed-seed 365-day session with a certifiable crop.
2. Apply for certification and confirm the transition countdown in the compliance card.
3. File a log entry and confirm record coverage increases without double counting.
4. Harvest and sell; confirm the premium and its eligibility reason are shown.
5. Enroll a field in an ecosystem market and confirm stacking checks.
6. Verify the enrollment from its record, settle the credits, and confirm cash and clawback exposure.
7. Apply for a grant, file the acreage report, and close the program documents from a document picker.

## Core dependencies (out of scope)
- None: `apply_certification`, `log_certification_record`, `file_log_entry`, `enroll_ecosystem_market`, `verify_ecosystem_credits`, `settle_ecosystem_credits`, `apply_grant`, `file_acreage_report` and `close_program_documents` are registered.
- F09-01: organic's multi-year transition makes the organic premium unreachable inside a 365-day season; that transition length is a core catalog property, not a frontend fix.
