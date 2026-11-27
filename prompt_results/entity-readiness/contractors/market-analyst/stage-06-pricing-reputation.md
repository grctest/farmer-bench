# Stage 6: Pricing and reputation — market analyst

**Stage verdict: Partially functional.** Fees are state-derived from fixed catalog values, not caller-controlled; the published fee can be waived by a covering subscription.

Evidence classes: source-verified = direct read of current src/ symbol; committed-artifact = dated repository artifact; historical = prior audit; runtime-probed = only if a fixed-seed dispatcher probe was actually run (none were run here). All claims below are source-verified unless marked otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Public tool/action + schema | src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries :201-631 / src/farmbench/tools/registry.ts#exportToolSchemas | source-verified | Schema: `inputSchema` admits `action`, `adviceReadId`, `read_id`, `signalRef`, `source`, `sourceId`, `source_id`, `topic`, crop/field/lot/machine/order/worker/work_order ids and year/day ranges (`src/farmbench/tools/registry/info-advice.ts:213-237`). |
| Registration + availability | src/farmbench/tools/registry/info-advice.ts:201-211; src/farmbench/tools/registry.ts:49,135 | source-verified | one entry, phase *, provider-visible; no hidden predicate |
| Handler / mutation | src/farmbench/tools/registry/info-advice.ts:240-629 | source-verified | see trace |
| Night / settle | src/farmbench/engine/finance-system.ts:146; src/farmbench/engine/tick.ts:80-106; src/farmbench/engine/ledger.ts:140-199 | source-verified | advanceAdviceNight and balanced ledger posting |
| Fee source | src/farmbench/engine/info-network.ts:115-123; src/farmbench/tools/registry/info-advice.ts:361-366,512-531 | source-verified | fixed catalog value; `postLedgerEntry` debits professional_fees, credits cash |
| Waiver | src/farmbench/engine/info-subscriptions.ts:32-58,165-175 | source-verified | covered source fee becomes 0; never caller-set |

## Complete end-to-end trace

- Registration: single `get_advice` entry `src/farmbench/tools/registry/info-advice.ts:201-631` merged into `TOOL_REGISTRY` at `src/farmbench/tools/registry.ts:49,135`; phase `*`, domain `observe`, `readOnly:false`.
- Schema: `inputSchema` admits `action`, `adviceReadId`, `read_id`, `signalRef`, `source`, `sourceId`, `source_id`, `topic`, crop/field/lot/machine/order/worker/work_order ids and year/day ranges (`src/farmbench/tools/registry/info-advice.ts:213-237`).
- Availability: `availableToolsForState` imposes no source-specific predicate; the handler's cash, owner-hour and topic guards are the only gates.
- Accuracy/bias shape `adviceObservation` (`src/farmbench/engine/info-network.ts:328-352`).
- No `adjustReputation` caller exists in the advice handler; buying advice is standing-neutral.
- Observation: retained reads and pending requests published by `src/farmbench/engine/observe.ts:2391-2401`; delivered signal by `src/farmbench/engine/observe-views.ts:1242`; alert paths in `observe-alerts.ts:1744`.
- Invariants: `assertAdviceState` (`src/farmbench/engine/state/invariants-extra.ts:1191-1254`) caps duplicate keys/pending requests at 24; `assertStateInvariants` (`state/invariants.ts`) is called by `runTick` (`src/farmbench/engine/tick.ts:102-104`).

## Findings at this stage

### ADV-02 — Medium: Published fixed fee is state-contingent (subscription waiver), not caller-adjustable

Evidence: Analyst `costCents: 50_000` (`src/farmbench/engine/info-network.ts:115-123`) is waived to 0 by an active `market_news` subscription (`src/farmbench/engine/info-subscriptions.ts:32-45,165-175`; `src/farmbench/tools/registry/info-advice.ts:361-366`). Caller cannot set it; the waiver is state-derived.

Fix: Publish `coveredBySubscription` and effective `costCents` (partially present at `src/farmbench/tools/registry/info-advice.ts:322-329,588-590`) and document the waiver in the profile table.

Regression (+): Unsubscribed agent is charged exactly 50,000¢ once; subscribed agent is charged 0 and sees a waiver flag.

Regression (-): A caller-supplied `costCents` is ignored and cannot reduce the charge.


Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat requires a 730-day horizon to reach its year_offset=1 harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not treated as proof of entity viability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime behavior is NOT re-probed.
