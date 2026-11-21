# Agent readiness review (v3) — the worker-safety and PPE farmer

This folder audits whether an AI agent can run **one narrow strategy end-to-end**: an injury-prevention manager whose edge is a protected crew, played through FarmBench's public tool surface over a full 365-day season. It compares the intent in the non-test `lat.md/` knowledge graph and the root `README.md` against the **current** shipped code, and verifies key claims with fixed-seed (`1`) dispatcher probes. No live model provider was invoked.

This is a genuine re-analysis derived from current source and seed-1 probes. This scenario has no v1/v2 audit folder; the related `large-crew-multi-foreman-farmer` v1/v2 audit was skimmed for context only, and no findings, line numbers or conclusions were copied. All citations were checked against current files.

## Scope

- **In scope:** the four-phase / 365-day clock; `get_safety_status` orientation; safety certifications and the certified-rate hazard discount; PPE stock and its effect on worker and owner Night injury rolls; live-temperature heat and repetitive-strain hazards with rest/rotation; confined-space bin entry, denial records and dust/fire loss; employment filings, workers-comp premiums and claims; and whether a fixed-seed year rewards safety spend through cash settlement and NAV.
- **Out of scope:** agronomy, trade, marketing, hiring-market depth, skill training beyond certification, enterprise expansion, the farmer's home life, illness/retirement/succession, and model-provider evaluation (`prompts/46-worker-safety-ppe-farmer.md` section 5).

## Method

1. Read every non-test `lat.md/*.md` file plus the root `README.md` (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), with special attention to `lat.md/environmental-systems.md`, `lat.md/compliance-trade.md`, `lat.md/machinery-labor.md`, `lat.md/community-welfare.md`, `lat.md/tool-domains.md` and `lat.md/tool-catalog.md`. Semantic `lat search` is unavailable without an LLM key, so direct reads were used.
2. Confirmed there is no v1/v2 folder for this scenario; skimmed the related `large-crew-multi-foreman-farmer` v2 audit for context only.
3. Adopted an agent's perspective: fresh `createRun({ seed: '1' })`, `createSession`, and tool calls via `invokeTool`. Probes covered tool discovery (401 registered tools), safety/PPE/filing status reads, PPE purchase, filing, hiring, `manage_workforce action=certify`, bin entry (allowed and denied), and a full 365-day advance (1460 ticks) to terminal NAV.
4. Cross-checked all seven stages against handlers, engine systems, dispatcher guards, invariants, obligations and observation, and verified the named symbols in `prompts/46-worker-safety-ppe-farmer.md` section 4.

Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` or `src/<path>#<symbol>`.

## Bottom line (fresh)

The safety tech tree is **mostly live and settles real state**, but it is observability-thin and has one new crash. The core loop works: `get_safety_status` reads certs/incidents/notices (`src/farmbench/tools/registry/observe.ts:1149-1179`); `manage_workforce action=certify` grants a real seeded certificate and posts the exam fee (`src/farmbench/engine/workforce.ts:402-499`, probe OK); `buy_ppe` stocks equipment and lowers the live Night injury multiplier from 1.0 to 0.5 for a respirator (`src/farmbench/engine/labour-compliance.ts:267-332`, seed-1 probe); worker and owner Night injury rolls read `ppeHazardFactor` and heat/certification factors (`src/farmbench/engine/labor-system.ts:94-148,299-321,677-693`); bin entry enforces gates, records denials and applies a 10% smoke-damage loss on high-risk entries (`src/farmbench/engine/bin-entry.ts:49-123`, verified directly); and employment filings/comp claims post to the ledger (`src/farmbench/engine/labour-compliance.ts:126-264`, `src/farmbench/engine/labour-management.ts:743-791`).

What breaks or degrades NOW:
- **NEW critical crash:** `bin_entry` accepts a caller-supplied `lotId` that does not exist in inventory, writes an invalid `binEntries` record, and the next phase advance throws `TypeError: bin entry references unknown lot …` (`src/farmbench/tools/registry/operations.ts:479-516`; `src/farmbench/engine/bin-entry.ts:126-136`; reproduced in a seed-1 probe).
- The 90-day safety-inspection mechanic is entirely unwired dead code; no tool or Night caller can produce a `SAFETY_INSPECTION_DONE` notice (`src/farmbench/engine/safety.ts:180-296`).
- Heat/strain exposure, PPE stock and filing deadlines are fragmented across status tools and absent from `buildObservation`/`get_safety_status`; the agent must infer risk from generic weather and shift schedules with unpublished thresholds.
- Certification discounts are narrow: `sprayer_applicator`/`cdl` do not reduce worker Night injury hazard, and the ergonomic-strain path ignores PPE and certification entirely.
- Safety has no profit-opportunity signal, and a full no-op seed-1 year loses ~$54k NAV — the known external-data calibration gap (`README.md:3-7`).

Seed-1 probe highlights: 401 tools; `buy_ppe` respirator -> `ppeHazardFactor 0.5`; ` file_labour_compliance` on day 1 -> `penaltyCents 0`; `certify(W-1, equipment_training)` -> cert granted; denied bin entry -> `hazards` 1 and a `SAFETY_INCIDENT` notice; accepted bogus-lot bin entry -> next `end_phase` crash; full year -> NAV 26,586,000 -> 21,178,013 cents.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| WSP-1 | Critical | NEW | `bin_entry` accepts an unknown `lotId`, writes an invalid `binEntries` record, and crashes the next tick via `assertBinEntryState`. |
| WSP-2 | Medium | still-open | Safety-inspection machinery (`SAFETY_INSPECTION_INTERVAL_DAYS`, schedule/complete) is dead code with no tool or Night caller; force-majeure signoff cannot be produced. |
| WSP-3 | Medium | still-open | Heat/strain/PPE/filing exposure is not surfaced in `get_safety_status` or `buildObservation`; filing deadlines absent from `namedDeadlines`; thresholds unpublished. |
| WSP-4 | Medium | still-open | Certified-rate discount is too narrow and ergonomic strain ignores PPE/certification; owner Night roll omits the heat factor. |
| WSP-5 | Low | NEW | Two bin-entry paths with divergent side effects: `bin_entry` settles fully, `manage_storage enter_bin` is gate/notice-only. |
| WSP-6 | Low | still-open | `get_safety_status.hazards` is an incident count, not a hazard rate; naming misleads an agent comparing it with engine rates. |
| WSP-7 | Info | still-open | Safety is not a listed profit opportunity and whole-farm economics are uncalibrated: a no-op seed-1 year loses ~$54k NAV; no safety ROI signal. |

Status legend: **NEW** = surfaced by this v3 audit; **still-open** = a live limitation of the current tree; **FIXED** = verified repaired (none in this first-of-kind scenario).

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — `get_safety_status`, notices, observation and status surfaces |
| [stage-2-certification.md](stage-2-certification.md) | Certification — cert list, hire/exam paths, work-order gates, certified-rate multiplier |
| [stage-3-ppe.md](stage-3-ppe.md) | PPE — `buy_ppe`, `ppeHazardFactor`, worker and owner Night injury settlement |
| [stage-4-heat-and-ergonomics.md](stage-4-heat-and-ergonomics.md) | Heat and ergonomics — live-temperature heat factor, strain hazard, rest/rotation |
| [stage-5-bin-entry.md](stage-5-bin-entry.md) | Bin entry — confined-space gates, denial incidents, dust/fire loss, the new crash |
| [stage-6-employment.md](stage-6-employment.md) | Employment — filing deadlines, lateness penalties, workers-comp premiums and claims |
| [stage-7-profit.md](stage-7-profit.md) | Profit — 365-day settlement, safety spend vs exposure, NAV outcome |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact file/symbol fixes |

## Severity legend

- **Critical** — a documented core action is unusable or crashes the run (WSP-1).
- **High** — a load-bearing mechanic for this strategy is missing or unread (none found; the safety core is wired).
- **Medium** — a competent agent can still proceed, but the loop is degraded, dead or misleading (WSP-2/3/4).
- **Low / Info** — robustness, cohesion, documentation or evidence caveats (WSP-5/6/7).
