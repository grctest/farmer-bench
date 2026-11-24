# Stage 1 — Orientation (v4)

## Intended behavior

`prompts/46` §3.1 requires `get_safety_status` to expose required certifications, worker coverage, incidents and notices, with exposure and filing deadlines surfaced proactively.

## Current state

**Works.** `get_safety_status` (`src/farmbench/tools/registry/observe.ts:1152-1185`) reads required certs, per-worker cert coverage, incident count and recent safety notices. `namedDeadlines` now publishes `labour_filing:` deadlines with `enablingTool:'file_labour_compliance'` (`src/farmbench/engine/observe-alerts.ts:462-479`) and a `safety_inspection` deadline with `enablingTool:'get_safety_status'` (`:490-505`). `get_labour_compliance_status` exposes `requirements`, `filings`, `ppe` and `ppeHazardFactor` (`src/farmbench/tools/registry/compliance.ts:858-871`).

**Broken/missing.** WSP-3/WSP-6 residual: probe `get_safety_status` keys were `["hazards","requiredCertifications","workers","recentNotices"]` — no PPE, heat/strain, or `filingDaysUntil`; `buildObservation` has no safety block; no `get_owner_exposure` tool; `hazards` is an incident count, not a rate.

## Fix

Extend `get_safety_status` with `ppeHazardFactor`, heat/strain summaries and filing days-until; register `get_owner_exposure`; rename `hazards` → `incidentCount`.

## Verdict

Deadline orientation improved materially; the safety status itself remains count-only and hazard-thin.
