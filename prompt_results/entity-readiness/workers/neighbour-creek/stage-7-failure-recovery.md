# Stage 7: Failure modes and recovery

**Verdict: PARTIAL.** Rejections are specific and non-destructive, and caller-forged values are ignored, but the "blocked sale on low standing" failure mode does not exist for neighbours, and recovery of the reputation graph after a Night complaint is not implemented.

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Failure mode | Observed behaviour | Evidence | Class |
|---|---|---|---|
| Missing counterparty key | `UNKNOWN_NEIGHBOUR` with the id echoed | `src/farmbench/tools/registry/community.ts:869-872`, `:1360-1363`, `:1577-1580` | source-verified |
| Out-of-range standing | Clamped 0..100, never stored raw | `src/farmbench/engine/community.ts:924-931`; `src/farmbench/engine/reputation.ts:494-500` | source-verified |
| Blocked sale on low standing | **Not implemented** — neighbour sale blocks are food-safety only; standing only changes price | `src/farmbench/engine/community.ts:388-462`; `src/farmbench/tools/registry/community.ts:971-985` | source-verified |
| Missed lease notice | N/A for a water body (no lease) | `src/farmbench/engine/lease-shared.ts:19-30` | source-verified |
| Caller-forged band/score | Ignored; score re-derived from persisted standing | `src/farmbench/tools/registry/community.ts:428-445` | source-verified |
| Caller-forged magnitude | Clamped and echoed as `ignoredArgs` | `src/farmbench/tools/registry/community.ts:1591-1597` | source-verified |
| Recovery after complaint | `respond_to_complaint` consumes the notice and restores bounded standing | `src/farmbench/tools/registry/community.ts:1717-1817` | source-verified |
| Recovery of reputation graph | Not implemented for Night/drift complaints (graph never written) | `src/farmbench/engine/community.ts:625-642` | source-verified |

## Trace

- Public tools: `trade_with_neighbour`, `donate`, `file_complaint`, `respond_to_complaint`, `share_equipment`.
- Handler: each returns `{ state, code, data }` with a specific code.
- Engine mutation: only on success; rejection paths return the input state unchanged.
- Persisted state: notices are the recovery tokens (`NOTICE-COMPLAINT-*`).
- Observation / alert: `communityAlerts` points to `respond_to_complaint`.

## Note

Low standing is a pricing signal, not an access gate, for neighbours. This is a design gap only if the documented capability promises a block; it is recorded as Low in NC-04/NC-01 context.
