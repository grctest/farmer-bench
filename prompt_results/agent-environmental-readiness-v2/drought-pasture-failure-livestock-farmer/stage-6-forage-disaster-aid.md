# Stage 6 — Forage disaster aid

**Question:** is drought eligible for aid, and does payment settle to cash?

**Design intent:** `lat.md/information-programs.md#Programs` documents `evaluateDisasterAid` with current-event checks, 30-day notice, documents, acre caps and a 45-day receivable lag; `lat.md/compliance-trade.md` supplies filing/document rules.

**Source-verified mechanics:**
- `src/farmbench/engine/disaster-aid.ts:12-19` — `FORAGE_DISASTER_EVENTS` includes `'drought'` (also flood, winter_storm, forage_failure, heat_wave, cold_snap).
- `:22-48` — rates feed 12,000¢/ac, grazing 6,000¢/ac; pools 3,000,000 / 1,500,000¢; notice 30 days; lag 45 days.
- `evaluateDisasterAid` (`:147-259`): requires the event record active over the loss day, event id in the allow-list, `claimNoticeMet`, all required documents filed, state-backed filing agreement (loss day/acres/documents), positive acres within `farmAcreageForAid`, and pool headroom; returns specific codes `UNLINKED_EVENT`, `LATE_NOTICE`, `MISSING_DOCUMENT`, `UNVERIFIED_DOCUMENT`, `INVALID_LOSS`, `INVALID_ACRES`, `FUNDS_EXHAUSTED`.
- Tool exposure: `src/farmbench/tools/registry/disaster-aid.ts#claim_disaster_aid` (order 59.95, M/A/E) with an explicit description naming `file_acreage_report` and `enroll_insurance` enabling tools; on eligibility it posts a balanced `receivables`/`gov_payments` ledger entry and schedules a `grant_payment` (`:205-244`).
- Prerequisites (`:43-68`): a filed acreage report for the year and at least one crop insurance policy; each missing item returns `DISASTER_PREREQUISITE_MISSING` with an `enablingTool`.

**Assessment:** Fully exposed, gated, enabling-tool-rich and settled. The 30-day notice clock and document checks are real, and the payout is a scheduled receivable — not a notice-only result. The acreage/insurance prerequisites are an intentional (documented) gate, not a defect.

**Caveat (LOW):** the tool's `evaluateDisasterAid` call is wrapped in a `try/catch` that maps any thrown `RangeError` to generic `VALIDATION_ERROR` (`registry/disaster-aid.ts:148-169`), losing the structured reason; an agent with an out-of-range `lossDay` cannot tell which day is invalid.
