# Stage 1 — Orientation (v4)

**Works.** `get_certifications`, `get_records_status`, `get_ecosystem_markets` and `get_upcoming_obligations` are registered and `readOnly` (CE-11 FIXED). `get_upcoming_obligations` now publishes an `fsa_election` deadline with `enablingTool:'apply_grant'` from the engine constant (`src/farmbench/tools/registry/finance.ts:120`). A light seed-1 probe confirmed `get_enterprise_status`-style read tools respond; `close_program_documents` is registered.

**Broken.** `namedDeadlines` (`src/farmbench/engine/observe-alerts.ts#namedDeadlines:309`) still omits FSA payment/acreage, CRP day 200, ecosystem contract end and certification transition completion (CE-9 PARTIAL). `get_ecosystem_markets` shows `navCents` but not pending clawback liability (NEW-16).

**Fix.** Project the missing terms from published engine constants with `enablingTool`, and add `pendingClawbackCents` per record.
