# Stage — Failure modes and recovery (mycorrhizal_inoculant / seed_treatment (2,600¢ / 1,500¢ per acre))

Rejections are specific and non-destructive: UNKNOWN_FIELD, UNKNOWN_PRODUCT, RECORD_CAP_EXCEEDED, INSUFFICIENT_FUNDS; a same-stamp repeat is an idempotent zero-cost acknowledgement. Caller-forged rate/quantity cannot change engine-derived cost.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Unknown field/product | soil-amendments.ts:150-152 | source-verified | present |
| Record cap | MAX_AMENDMENTS_PER_FIELD=6 (:68,154) | source-verified | present |
| Insufficient funds | INSUFFICIENT_FUNDS (:186-188) | source-verified | present |
| Idempotency | same id+stamp → ok,cost 0 (:160-169) | source-verified | present |
| No timing/wrong-crop gate | any M/A/E day and crop accepted (:148-188) | source-verified | absent |

## End-to-end trace

- **Public tool/action:** `apply_soil_amendment` rejection codes.
- **Registration/availability:** `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:578) is the single ordered registry; `providerVisibleTools` (:736) and `exportToolSchemas` (:802) expose the provider surface; `availableToolsForState` (:714) applies the state/phase predicate and `findTool` (:674) resolves names. The dispatcher (`invokeTool`, src/farmbench/runner/dispatcher.ts:835; `availableToolsForState` call at :496) validates (`validateToolArgs`) and normalizes (`normalizeToolArgKeys`) arguments before dispatch.
- **Handler:** Validation returns `{ok:false,code}` without mutating state before the debit.
- **Engine mutation:** No state write on rejection; idempotent repeat posts nothing.
- **Scheduler/Night:** Not applicable to rejections.
- **Persisted state/invariants:** Cap and stamp checks precede the ledger write.
- **Observation:** Codes are specific; enabling tool for recovery is mislabeled (F toolname).
- **Ledger/NAV:** Rejected paths post nothing.

## Related findings

- F window (no wrong-crop/out-of-window gate); F toolname.

## Resolved / now-fixed since prior audit

**Confirmed live (source-verified pass):** `recordPrepaidAmendment` (soil-amendments.ts:303-339) lets a treated seed lot carry its biological into planting without a second charge, and shares the same `durationDays` window logic. No stale finding newly resolved in this re-run; open findings are indexed in `findings-and-fixes.md`.

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, full check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
