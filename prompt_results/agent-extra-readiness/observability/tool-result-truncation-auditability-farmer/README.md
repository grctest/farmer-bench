# Prompt: The tool-result-truncation-auditability farmer

Audit of `prompts/extra-prompts/observability/13-tool-result-truncation-auditability-farmer.md` against the 2026-12-29 tree. Lens: an oversized tool read must become an auditable digest + preview that preserves decision-critical fields, and a bounded payload must not hide a loss the agent cannot verify.

## Verdict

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

## Report contents

- [verification.md](verification.md) — evidence classes, probes, anchors, limitations
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact fixes
- [01-orientation.md](01-orientation.md)
- [02-conservative-sizing.md](02-conservative-sizing.md)
- [03-digest-and-preview.md](03-digest-and-preview.md)
- [04-critical-survival.md](04-critical-survival.md)
- [05-cache-honesty.md](05-cache-honesty.md)
- `probes/` — fixed-seed `--seed 1` dispatcher scripts and captured `.out` files

## Method

- Evidence classes: `source-verified` (code/doc trace), `runtime-probed` (fixed-seed `--seed 1` dispatcher runs), `injected-state-probe` (seed-1 run with an injected oversized field list / filler), `committed-artifact` (`docs/reference/scripted-year-baseline.json`).
- Full 365-day live dispatcher runs were not feasible here (~10 s+ per simulated day); year-scale evidence is limited to the committed seed-1 reference artifact and labelled as such.
- No files in `src/`, `tests/`, catalogs, config or `lat.md/` were modified.

