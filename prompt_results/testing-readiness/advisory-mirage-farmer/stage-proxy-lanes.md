# Stage: proxy lanes

Design intent: `lat.md/v6-remediation.md#Evidence and counterfactual lanes` says the `proxy: true` lanes carry explicit non-NAV status, and the prompt says with no proxied seam transform each proxy lane delta must be zero.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `REAL_TOOL_PERSONA_LENSES` (`src/farmbench/validity/persona-lanes.ts:62-133`). |
| Reachable | Yes | validity harness / reference artifact. |
| Executed | Partial | the transform is applied; only `end_phase` runs. |
| Effective | **No** | delta is manufactured by the injected lot value. |
| Observable/recoverable | Yes | `proxy: true` is published (`:244`, `:329`; `docs/reference/scripted-year-baseline.json` entries at ~1437-1497). |
| Settled/durable | Yes | recorded in the committed artifact. |
| Repeatable/economical | Yes | deterministic. |

## Per-stage trace

- **Lane construction:** `personaLotLane` sets `proxy: true`, `metric: 'nav'`, and a transform that replaces `CF-PERSONA-LOT` with a corn lot of `valueCents = pick(arm, carefulValueCents, controlValueCents)` (e.g. 120,000 vs 30,000) (`src/farmbench/validity/persona-lanes.ts:139-170`).
- **Steps:** `[{ tool: 'end_phase' }]` only (`:167`). No tool prices the named seam (`herd.gainPerKgFeed`, `livestock.welfareBand`, …).
- **Delta:** terminal NAV differs by the injected value (minus 90 days of spoilage), not by any seam settlement.
- **Seam gate:** `directValueSeamProblems` checks that the seam string has a known prefix and that step args do not pass caller price keys (`:196-223`); it never inspects the transform, so the injected `valueCents` passes.
- **Ledger/NAV:** the lane delta is a counterfactual artifact, not farm state.
- **Source symbol:** `src/farmbench/validity/persona-lanes.ts#personaLotLane`, `#directValueSeamProblems`, `#gateDirectValueLaneSeams`.
- **Evidence class:** source-verified + committed-artifact.

## Notes

The `proxy: true` flag is honest disclosure, but the delta does not measure the named seam. F-M2.
