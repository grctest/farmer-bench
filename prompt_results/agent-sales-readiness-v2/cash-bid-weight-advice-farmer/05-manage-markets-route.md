# Stage 5 — Manage-markets route

**Question:** do the `manage_markets action=bid` and `action=weight` dispatcher
routes exist and return real state, not just notices?

## What the source shows

- Both routes exist in `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries`
  and are dispatched through the standard `invokeTool` path.
- Both return `state` unchanged. They return computed data (bid, spread,
  assessment), not notices, and they write no state:
  `return { state, code: 'OK', data: { ... } }`.
- `action: 'enable'` is the only mutating branch of the same tool; it stamps the
  rhythm seam.
- Validation branches return structured rejections: `VALIDATION_ERROR` for an
  unknown action or species, `UNKNOWN_CROP`, `UNKNOWN_LOT`, `UNKNOWN_ID`.

## Verdict

**Read-only by design (finding F1, Low).** The prompt's bar ("real state, not
just notices") is only met in the sense that real state is *read*: the routes are
advisory and mutate nothing. That is the documented intent
(`lat.md/events-markets.md` calls cash bids advisory, "not settlement
authorities"), but under the audit's strict rule an advisory-only helper is a
finding, so it is recorded rather than passed.

## Evidence

Source-verified: `registry/market-rhythm.ts`.
