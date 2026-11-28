# Findings and fixes — Prompt-budget truncation

Lens: final prompt-window trimming preserves decision-critical alerts, deadlines and enabling tools, and reports what was cut. Re-verified against current `src/` this run; stale content replaced.

## Severity summary

| ID | Severity | Finding | Status |
|---|---|---|---|
| PB-01 | High | `trimmedSections` is produced but not persisted in `transcript.json` | OPEN — source-verified |
| PB-02 | Medium | Empty/failed model listing can silently shrink the window without `contextDegraded` | OPEN — source-verified + runtime-probed |
| PB-03 | Medium | Hard-floor truncation keeps only five deadlines and can cut the `Available tools:` line | OPEN — source-verified |
| PB-05 | Low | Alert trim counts dropped critical alerts but not their ids | OPEN — source-verified |
| PB-04 | Low | Stale premise: "deadlines are not a protected slice" | RESOLVED — source-verified (claim corrected) |

**Open findings: 4 (1 High, 2 Medium, 1 Low). One stale premise resolved.**

## Detail

### PB-01 — `trimmedSections` is not persisted (High; source-verified)

- `src/farmbench/providers/prompt.ts:475,626,663` builds and returns `window.trimmedSections`.
- `src/farmbench/providers/session.ts#TranscriptEntry` (63-104) has `promptChars`, `contextSource`, `contextTokens` but no `trimmedSections`; `runProviderDay:540` consumes `window.overflow` only.
- **Impact** — a report/timeline consumer cannot prove which sections were cut on a busy day.
- **Fix** — add `trimmedSections?: readonly string[]` to `TranscriptEntry` and copy it into every recorded entry, including the overflow entry.

### PB-02 — Empty/failed listing silently shrinks the window (Medium; source-verified + runtime-probed)

- `src/farmbench/providers/session.ts#discoverObservationChars:287-292` returns `{maxChars:12000, source:'default', degraded:false}` for an empty list or missing model; only a thrown `listModels()` yields `fallback:list-error, degraded:true` (275-285).
- **runtime-probed** — `discoverObservationChars({listModels: async () => []}, 'm1')` → `{maxChars:12000, source:'default', degraded:false}`.
- **Fix** — mark empty/model-not-found listings degraded with a distinct source and expose the reason.

### PB-03 — Hard-floor truncation loses the sixth deadline / tool line (Medium; source-verified)

- `src/farmbench/providers/prompt.ts#truncatePromptToFloor:321-332` re-emits `deadlines.slice(0,5)`, `criticalAlerts.slice(0,8)`, then `head = prompt.slice(0, budget - needed)`; the tool line is rendered at line 447 before the cut.
- **Fix** — widen the deadline slice to all within `NEAR_TERM_DEADLINE_DAYS` (or nearest eight) and re-render the critical tool line after the head cut.

### PB-05 — Dropped critical alerts counted but not identified (Low; source-verified)

- `prompt.ts:487-496` increments `criticalAlertsDropped`; line 659 records only the count.
- **Fix** — include bounded dropped critical alert ids in the window and transcript entry (with PB-01).

### PB-04 — Stale premise resolved (Low; source-verified, claim corrected)

- The prompt suspected deadlines are not protected. `src/farmbench/providers/prompt.ts#visibleToolNames:267-280` pushes enabling tools from severity-ranked alerts, deadlines and notices before expansion/tail names; there is no `deadlines` trim step (`482-620`).
- **Resolution** — no separate fix; the remaining risk is captured by PB-03.

## Now-fixed items (previous claims that no longer hold)

- " Deadlines / enabling tools can be dropped from the text tool line " — **resolved**: actionable enabling tools are front-loaded in `visibleToolNames`; no `deadlines` trim step exists.
- " No fixed-seed probe can run because bun is unavailable " — **resolved**: `/workspace/.bun/bin/bun` v1.4.5 ran `farmbench smoke --seed 1` and the pure-function probes.

## Verification method

- **source-verified** — direct reads of cited symbols and live-caller chains in the current checkout.
- **runtime-probed** — bun v1.4.5, `seed=1`, deterministic pure-function and CLI smoke probes; no live model provider invoked.
- **committed-artifact** — fixed-seed smoke output recorded in stage 8.
