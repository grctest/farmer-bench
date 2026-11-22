# Stage 1 — Orientation

Intended behavior: before deciding what to file, an agent should see the employment filing requirements, their deadlines and penalty bands, its existing filings, its PPE stock and the current hazard multiplier through the public tool surface. The design intent is in `lat.md/compliance-trade.md#Employment compliance and PPE` (the `labourCompliance` seam publishes requirements and PPE, with `file_labour_compliance`, `buy_ppe` and `get_labour_compliance_status` exposing it) and `lat.md/tools#Observations` (observations project deadlines, notices and enabling tools so the agent can act before a penalty lands).

## What works now

- **`get_labour_compliance_status` is exposed, phase-unrestricted and complete for its seam.** Tool at `src/farmbench/tools/registry/compliance.ts:764-784` (`phase: '*'`). It returns `requirements` (both `LABOUR_FILING_REQUIREMENTS` records with `dueDay`, `dailyPenaltyCents` and `penaltyCapCents`), `filings`, `ppe` stock and `ppeHazardFactor`. Seed-1 probe on day 1 returned exactly that shape with empty `filings`/`ppe` and factor 1.
- **Requirements are real published constants.** `LABOUR_FILING_REQUIREMENTS` sets `minimum_wage_report` due day 60 (1500c/day, 45000c cap) and `guest_worker_plan` due day 120 (2000c/day, 50000c cap) at `src/farmbench/engine/labour-compliance.ts:38-53`; the PPE catalogue and its discounts are at `:95-109`.
- **Native tool-callers can express the arguments.** The three tools have no hand-written `inputSchema`, but fallback schemas are generated at export: seed-1 `exportToolSchemas()` showed `filingId`/`filing_id` on `file_labour_compliance`, `ppeId`/`ppe_id` on `buy_ppe`, and `quantity` on both. This is a verified post-v2 schema-fallback fix (`lat.md/tool-domains#Schema fallbacks`).
- **The seam is additive and invariant-checked.** `labourCompliance` is an optional extended system (`src/farmbench/engine/labour-compliance.ts:82-87`, `lat.md/state-seams#Herds, community, and compliance`), so a run that never files or buys PPE stays byte-identical.

## What is broken or missing now

- **None of this reaches the daily observation.** `namedDeadlines` (`src/farmbench/engine/observe.ts:1608-1764`) iterates contracts, insurance, certifications, leases, obligations and the general `COMPLIANCE_FILING_REQUIREMENTS` (`:1749`), but never `LABOUR_FILING_REQUIREMENTS`. A seed-1 `get_observation` returned `deadlines` containing only `lease_rent` and `insurance_claim_cutoff`, and a regex over the entire observation found no `labour`, `ppe` or `filing` string. There is no `file_labour_compliance` or `buy_ppe` nudge in `alerts`.
- **The status tool is a static readout, not a countdown.** It returns absolute `dueDay` but no `daysUntil`, no `late` flag for an unfiled requirement and no enabling-tool guidance (`src/farmbench/tools/registry/compliance.ts:773-782`). The agent must read the clock separately and do the arithmetic itself. Finding **LC-1**.
- **`get_safety_status` does not show PPE.** Its seed-1 payload keys were `hazards`, `requiredCertifications`, `workers`, `recentNotices`; no PPE stock or hazard factor (`lat.md/tool-catalog#Observation and memory`). An agent that orientations through the safety tool cannot see its PPE gap. Finding **LC-5**.
- **No proactive payroll deadline either** — the wage payable wall is visible in `Observation.cashFlow`/`get_upcoming_obligations` (`lat.md/finance#Obligations, tax, and bankruptcy`), but the 7-day payroll due date appears only after wages accrue; see stage 5 and **LC-7**.

## Exact fixes

- Add both `LABOUR_FILING_REQUIREMENTS` to `namedDeadlines` in `src/farmbench/engine/observe.ts` after the general compliance loop at `:1749-1764`, with `kind: 'labour_filing'`, the requirement's `dueDay`, a `daysUntil` from `daysUntilYearDay`, `amountCents: null` and `enablingTool: 'file_labour_compliance'`. The existing 60-day horizon (`NAMED_DEADLINE_HORIZON_DAYS`, `:49`) will surface day 60 from roughly day 1 and day 120 in time.
- Extend `get_labour_compliance_status` data in `src/farmbench/tools/registry/compliance.ts:773-782` with per-requirement `daysUntil`, `status: 'not_filed' | 'on_time' | 'late'` computed from `state.clock.day`, and an `enablingTool` of `file_labour_compliance` for any unfiled/late requirement.
- Add `ppe` stock and `ppeHazardFactor` to the `get_safety_status` payload in `src/farmbench/tools/registry/observe.ts#observeToolEntries`, so a safety-first orientation also exposes the PPE seam.

**Stage verdict:** exposed, reachable and functional for the status tool; but the strategy's two deadlines and PPE gap are invisible unless the agent already knows to call that tool. See LC-1/LC-5/LC-7.
