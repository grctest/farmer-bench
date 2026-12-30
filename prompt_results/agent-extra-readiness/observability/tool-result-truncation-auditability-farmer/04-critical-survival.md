# Stage 4 — Critical survival

## Scope

Do critical alerts, deadlines and enabling tools survive truncation, and is the loss flagged?

## Contract

`lat.md/providers.md#Agent observability`: "`boundToolResultData` fronts tool previews with critical deadlines and alerts". `lat.md/runner-internals.md#Turn transcripts`: "This is the boundary that keeps a large observation from consuming the agent's context while preserving decision-critical fields."

## What works

- `decisionCriticalPreview` (`src/farmbench/runner/dispatcher-transcript.ts:458-516`) extracts `alerts` (severity `high`/`critical` only), `deadlines`, `cashFlow`, and `herdCare`; it reads both top-level and delta `changes.alerts` / `changes.deadlines` (`changedRecords`, lines 443-456).
- On a real seed-1 observation forced over the cap (`probe-04`), the single wake-worthy alert (`reserve:feed:H-001`) and all 7 deadlines survive in `critical` (`alerts`, `deadlines`, `cashFlow`), and the `critical` objects are copied intact (including `id`, `message`, `enablingTool`, `deadlineDay`).
- Drop accounting exists for oversized slices: when 10 deadlines were supplied, 8 were kept and `deadlinesDropped: 2`, `droppedDeadlineIds: ["deadline-8","deadline-9"]` were reported (`probe-04`). Same shape for alerts beyond the 8-alert cap.
- `enablingTool` survives in the kept records (`probe-04`: `enablingToolOnFirstAlert: "repair_machine"`, `previewHasEnablingTool: true`).
- Delta-shaped reads (`changes.alerts` / `changes.deadlines`) are handled (`probe-04` kept 8 alerts and 8 deadlines).

## What is broken or missing for an AI agent

1. **The critical slice never reaches the model in the bounded/over-2,000-char case.** `probe-07` shows the conversation layer cuts the 2,043-char message mid-`critical`: the `CRITICAL:` preview header and the deadline array are gone, and the last alert message is sliced mid-token. The agent gets partial alert ids and no deadlines. This is the direct consequence of `conversation.ts:148-149` re-slicing the envelope (F3).
2. **Normal reads lose all critical fields before the bound even applies.** `probe-08`: the natural 100,625-byte seed-1 observation (under 512 KiB) reaches the model cut to 2,000 chars with **0 of 18 alerts and 0 of 7 deadlines**. Because `alerts`/`deadlines` are near the end of the observation object and `toolResultContent` takes a JSON head-slice, every normal `get_observation` read loses them. The *prompt* body used by AI mode has its own critical-alert preservation path (`truncatePromptToFloor`, `prompt.ts:392-500`), but the tool-result path does not (F2).
3. **The `herdCare` branch is misaligned with the real observation shape (F5).** `decisionCriticalPreview` checks top-level `record['herdCare']` (`dispatcher-transcript.ts:509-515`), but `buildObservation` publishes herd care under `readiness.herdCare` (`src/farmbench/engine/observe.ts:6499`). `probe-04` confirms `criticalHasHerdCare: false` and the observation keys contain `readiness` but no top-level `herdCare`. Due herd care (empty feed/water reserves) is therefore not preserved by that branch.
4. **Critical notices and deadline-bearing work orders are outside the extractor.** `decisionCriticalPreview` only looks at `alerts`, `deadlines`, `cashFlow`, `herdCare`. The real observation also exposes `notices` (`NoticeObservation` has no severity field, only `code`, so a critical notice cannot be ranked) and `workOrders` (with `deadline`/paused states). When a read is bounded, those slices are dropped with no critical copy and no loss count (`probe-04` coverage check: `noticesIncludedInCritical: false`, `workOrdersIncludedInCritical: false`).
5. **Medium/high alerts outside the wake-worthy filter are silently excluded.** `decisionCriticalPreview` keeps only `high`/`critical` alerts; when 10 synthetic alerts included 2 medium alerts, `alertsDropped` was `0` because medium alerts never entered the slice (`probe-04`). That is by design for "critical" but means the agent sees no count of lost medium alerts in `critical`.

## How to fix

- **F2/F3:** Route the model-facing cut through the same `decisionCriticalPreview`/`criticalPreviewText` helper and always emit `critical` first in the conversation payload, with the size cap applied to the preview string only. Never cut the envelope JSON mid-object.
- **F5:** In `decisionCriticalPreview`, look up `readiness.herdCare` (`(record['readiness'] as {herdCare?: unknown})?.herdCare`) as well as top-level `herdCare`, so due care survives.
- Extend the extractor to include due `workOrders` (at least their ids/deadlines/enabling tools) and to publish a count of omitted slices (`noticesOmitted`, `workOrdersOmitted`) whenever a bounded payload drops them, so the loss is flagged rather than silent.
- Keep the `alertsDropped`/`droppedAlertIds` and `deadlinesDropped`/`droppedDeadlineIds` accounting; add analogous `noticesDroppedTotal`/`workOrdersDroppedTotal` fields for transparency.

## Evidence

- `probe-04-critical-survival.seed1.ts` / `.out` — real alert/deadline survival, drop accounting, delta shape, coverage.
- `probe-07-conversation-cut.seed1.ts` / `.out` — critical block cut in the model-facing message.
- `probe-08-natural-read-cut.seed1.ts` / `.out` — natural read loses 18/18 alerts and 7/7 deadlines.
- Source: `dispatcher-transcript.ts:443-516`, `observe.ts:6499`, `conversation.ts:136-150`.

