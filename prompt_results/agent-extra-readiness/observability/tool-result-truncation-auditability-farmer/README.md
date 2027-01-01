# Prompt: The tool-result-truncation-auditability farmer

Audit of `prompts/extra-prompts/observability/13-tool-result-truncation-auditability-farmer.md` against the 2026-12-29 tree. Lens: an oversized tool read must become an auditable digest + preview that preserves decision-critical fields, and a bounded payload must not hide a loss the agent cannot verify.

## Verdict after implementation (2026-12-31)

**Ready — every finding from the 2026-12-29 audit is implemented and verified.**
The published cap, the digest envelope and the conservative estimator hold on the
live path, and the model-facing message now carries the same auditable envelope
instead of a raw slice:

- an over-cap read returns `{truncated, bytes, limit, digest, critical, preview}`
  from `invokeTool` and records `resultDigest`/`resultBytes`/`resultLimit` on the
  transcript entry (persisted in `transcript_entry.result_json`), so the digest
  stays verifiable after the session (`probe-09`, F1/F7);
- a normal observation over the 2,000-character message budget is bounded
  structure-aware, keeping the digest and every wake-worthy alert id plus every
  deadline id with its `enablingTool` (F2/F3, `probe-07`, `probe-08` re-run);
- the prompt template and the `get_observation` schema disclose the cap and the
  envelope (F4, `probe-09`);
- the critical slice reads `readiness.herdCare`, paused/near-due `workOrders`,
  and counts the slices it leaves out (`alertsOmitted`, `workOrdersOmitted`,
  `noticesOmitted`) instead of dropping them silently (F5/F10/F11);
- `estimateJsonBytes` counts shared references per occurrence (DAG) and measures
  `toJSON` values, so real observations use the fast path again (F6/F8);
- the prompt body cache key includes today's transcript content (F12).

The original audit evidence below is kept unchanged as the pre-fix record; the
"Implementation status" section of
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31)
lists per-finding files, tests and probes.

## Verdict (2026-12-29 audit, pre-fix)

**Not ready** — the published 512 KiB bound (`MAX_TOOL_RESULT_BYTES`) and the `{truncated, bytes, limit, digest, critical, preview}` envelope exist and verify in isolation, but the live path fails the contract in two ways:

1. **Oversized reads throw instead of bounding.** `boundToolResultData` calls `canonicalHash(data)` for the digest (`src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData`), and every natural `get_observation` payload carries `undefined` optional properties (`pendingSoilTest`, `readyTick`, `lastInteractionDay`, …) plus non-finite numbers are possible. `canonicalHash` throws `TypeError: Canonical JSON does not allow values of type undefined` (`src/farmbench/core/canonical.ts:152`). An over-cap read through `invokeTool` (`src/farmbench/runner/dispatcher.ts:1092`) therefore throws out of the dispatcher with no `harnessErrors`/transcript record, and the provider loop turns the batch into a day-aborting `harness_error` (`src/farmbench/providers/session.ts:1225-1280`). Reproduced by `probe-06`.
2. **Normal reads are silently cut at 2,000 chars.** A day-1 seed-1 `get_observation` is 100,625 bytes — under the 512 KiB cap, so `boundToolResultData` returns it untouched — and `conversation.ts#toolResultContent` then slices the whole envelope to 2,000 chars + `…[truncated]`. `alerts` and `deadlines` are at the tail of the observation object, so the model sees **0 of 18 alerts and 0 of 7 deadlines**, with no `digest`, no `critical` slice, and no structured `truncated` field (`probe-08`). Even when `boundToolResultData` has produced the envelope, the same 2,000-char cut lands inside `critical`, dropping deadlines and the preview (`probe-07`).

- Technical support: 6/6 cited source anchors resolve; the bound, digest, preview and estimator were exercised with fixed-seed `--seed 1` probes.
- Economic result: not re-probed for a full 365-day live year; the truncation path is view-only and never enters settlement, so profit is unaffected directly. The runtime hazard is an aborted provider day (`harness_error`) if an observation crosses the cap.

## Evidence summary

| Check | Result |
|---|---|
| `MAX_TOOL_RESULT_BYTES` published = 512 KiB | Pass (`524,288`) |
| Envelope carries `truncated/bytes/limit/digest/critical/preview` | Pass (`probe-01`, `probe-03`) |
| Digest matches `canonicalHash(original)` | Pass (`probe-03`) |
| Digest verifiable from persisted artifacts | **Fail** — transcript/store keep neither digest nor payload |
| Estimator conservative (estimate ≥ serialized bytes) | Pass on all serializable shapes (`probe-02`) |
| Estimator fast path usable on real observations | **Fail** — DAG refs return `limit + 1` (`probe-02`) |
| Oversized live read is bounded, not thrown | **Fail** — `TypeError` out of `invokeTool` (`probe-06`) |
| Natural read preserves critical alerts/deadlines for the model | **Fail** — 0/18 alerts, 0/7 deadlines survive the 2,000-char cut (`probe-08`) |
| Critical alerts/deadlines/enabling tools survive the envelope | Pass in the unbounded envelope (`probe-04`) |
| Loss flagged when > 8 wake-worthy alerts or deadlines | Pass for the critical slice (`probe-04`) |
| Orientation discloses the cap / truncation schema | **Fail** — absent from prompt and schema (`probe-01`) |
| Cache/idempotency/delta do not reintroduce raw data | Pass (`probe-05`) |
| Year-scale evidence | Not live-probed; committed seed-1 reference artifact records outcome/NAV/hash only |

## Post-fix evidence summary (2026-12-31)

| Check | Result |
|---|---|
| Oversized live read is bounded, not thrown | Pass (`probe-09`: `{truncated:true, bytes:2318496, limit:524288, digest:<64 hex>, critical, preview}`, no throw) |
| Digest matches the JSON-clean original | Pass (regression test; `probe-03` still green) |
| Digest persisted on the transcript / run store | Pass (`resultDigest`/`resultBytes`/`resultLimit`, `transcript_entry.result_json` migration v13; `probes/probe-09`, `tests/unit/persistence/transcript-evidence.test.ts`) |
| Estimator conservative and usable on real observations | Pass (`probe-09`: DAG 220 B, natural estimate 224,061 for 152,521 B) |
| Natural read preserves critical alerts/deadlines for the model | Pass (`probe-09`: 4 wake-worthy alert ids, 6/6 deadline ids; `probe-08` re-run shares the same shape) |
| Bounded envelope reaches the model intact (digest + critical ids) | Pass (`probe-07` re-run: 1,913-char message, `containsAllCriticalAlertIds:true`) |
| Orientation discloses the cap / truncation schema | Pass (`probe-09`: prompt mentions 524288 and the envelope; schema mentions truncation) |
| Critical slice covers herd care, work orders and loss counts | Pass (`probe-09`: `herdCare`, `workOrders:["wo-paused"]`, `workOrdersOmitted:1`, `noticesOmitted:1`, `alertsOmitted:21`) |
| Cache/idempotency/delta do not reintroduce raw data | Pass (`probe-05` unchanged; prompt body cache key now hashes the transcript content) |
| Year-scale evidence | Not live-probed here; committed seed-1 reference artifact unchanged |

## Report contents

- [verification.md](verification.md) — evidence classes, probes, anchors, limitations
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact fixes
- [01-orientation.md](01-orientation.md)
- [02-conservative-sizing.md](02-conservative-sizing.md)
- [03-digest-and-preview.md](03-digest-and-preview.md)
- [04-critical-survival.md](04-critical-survival.md)
- [05-cache-honesty.md](05-cache-honesty.md)
- `probes/` — fixed-seed `--seed 1` dispatcher scripts and captured `.out` files
- [implementation-notes.md](implementation-notes.md) — what was changed, per finding, and how it was verified

## Method

- Evidence classes: `source-verified` (code/doc trace), `runtime-probed` (fixed-seed `--seed 1` dispatcher runs), `injected-state-probe` (seed-1 run with an injected oversized field list / filler), `committed-artifact` (`docs/reference/scripted-year-baseline.json`).
- Full 365-day live dispatcher runs were not feasible here (~10 s+ per simulated day); year-scale evidence is limited to the committed seed-1 reference artifact and labelled as such.
- No files in `src/`, `tests/`, catalogs, config or `lat.md/` were modified.

