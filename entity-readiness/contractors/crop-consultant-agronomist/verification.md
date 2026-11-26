# Verification — Crop consultant / Agronomist audit

## What was verified and how

- **Source-first:** current `src/` was read and findings formed before any prior audit was consulted. `lat search` returned no results (no semantic index); `lat locate "agronomist"` found no section; direct reads and `grep` were used.
- **Read set:** all non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**`, `lat.md/.cache/**`) plus root `README.md` and `CHANGELOG.md`. `plans/`, `deferred/` and prior audits were not used for status.
- **Trace root:** `src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → `consultationToolEntries#invoke` → `requestConsultation`/`advanceConsultationNight` → Night finance composer → `consultationAlerts`/`buildObservation` → ledger/scoring → `assertStateInvariants`/`assertConsultationState`.
- **Callers searched:** `advanceConsultationNight` (one live caller: `src/farmbench/engine/finance-system.ts:139`), `consultationAlerts` (one live caller: `src/farmbench/engine/observe-views.ts:2147`), `requestConsultation` (tool handler `registry/consultation.ts:39`, `letters.ts:45`, `commands.ts:135`), `assertConsultationState` (hub `invariants.ts:133`), and every suggestion consumer (only `field-work-resistance.ts:127-154`).

## Checks performed (source evidence)

| Check | Result | Evidence |
|---|---|---|
| Specialist id/values exactly `agronomist`/Crop consultant/15000¢/3d/.86/.12/conflict/crop | Pass | `src/farmbench/engine/consultation.ts:25-32`, `:103` |
| `SPECIALIST_TOPICS` routes `crop` only to agronomist | Pass | `consultation.ts:99-108` |
| One registry entry, no duplicate/shadow | Pass | `tools/registry/consultation.ts:17-89`; `tools/registry.ts:25,130,432-441` |
| Provider-visible, complete arg/alias schema | Pass | `registry.ts:520-522,586-645`; `input-schema-fallbacks.ts:574-590`, JSON `tools.manage_consultation` |
| Reachable from opening state in M/A/E | Pass | `consultation.ts:22-24`; `registry.ts:485-517` |
| Caps 24/6, brief ≥12, cash gate, safe codes | Pass | `engine/consultation.ts:190-226`; codes present in `tools/tool-codes.ts` |
| Single 15000¢ debit to `professional_fees`, no reply re-charge | Pass | `consultation.ts:246-262`; `ledger.ts#CHART_OF_ACCOUNTS` |
| Reply on `consult.reliability`, bounded suggestion/confidence | Pass | `consultation.ts:282-345` |
| 3-day lag enforced by Night, not forgeable | Pass | `consultation.ts:227-230,289-297`; `finance-system.ts:94-98,139` |
| Seam persists and validated by invariant | Pass | `consultation.ts:143-148,172-180`; `invariants-extra.ts:1006-1044`; `invariants.ts:133` |
| Cash fee reduces NAV | Pass | `scoring.ts:508` (`cash: state.finance.cashCents`) |
| `crop_consultant` info source priced/biased/conflicted | Pass | `info-network.ts:70-78`; `info-advice.ts:205-272` |
| Advice does not itself mutate crop state | Pass | `consultation.ts:282-345` writes only record + notice |
| Standing read/updated by consultation | **Fail** | `reputation.ts:18-28` has no agronomist key; no import in `consultation.ts` (AGRO-002) |
| Reliability model changes agronomist's advice | **Fail** | conflict branch dominates `consultation.ts:318-322` (AGRO-003) |
| `treat`/`change_plan`/`investigate` reach real tools | **Fail** | only consumer is spray block `field-work-resistance.ts:127-154` (AGRO-004) |
| Agronomist spray block recoverable / second opinion works | **Fail** | no freshness, no crop-qualified second specialist (AGRO-001) |

## Not performed / not claimed

- No `bun test`, full `bun run check` chain, live model provider, or dispatcher probe was executed (no operator authorization).
- No runtime success, fixed-seed profitability, or "365-day season reaches terminal state" claim is made. A source-only audit can establish the defects and the permanent-lockout impossibility above, but cannot prove a dispatcher path succeeds.
- Committed artifacts (`lat.md/**`, `README.md`, `CHANGELOG.md`, prior audits) are dated intent/history, not proof of current runtime behavior.

## Deliverable integrity

- No source, test, catalog, configuration, or `lat.md/` file was modified.
- No sibling `entity-readiness/contractors/*` folder was read for status or modified except this folder's own deliverables.
- Output folder: `entity-readiness/contractors/crop-consultant-agronomist/` only.
