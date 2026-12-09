# Findings and fixes: forage-and-hay enterprise farmer

Fixed setup for every regression scenario: seed 42, `realism_v1`, standard diversified farm opening, 365-day horizon. Runtime: **not re-probed**.

## H-01 (Low, source-verified)

- **File/symbol:** `src/farmbench/tools/registry/markets.ts#sell_forage` (`markets.ts:772-784`).
- **Why:** the prompt's "still open F23-01" note says `cropId` comes from caller input and ignores the lot's persisted `storageQuality.cropId` for certification coverage. Current source prefers `lot.storageQuality.cropId`, falls back to the caller only when provenance is absent, and reports a mismatched caller crop as `ignoredForageCrop` (`779-784`). F23-01 **does not reproduce**.
- **Exact fix:** none in code; mark F23-01 resolved and keep a regression that a caller `cropId` differing from the lot provenance does not change the certification lookup.
- **Positive regression:** a lot with provenance `alfalfa` is certified as alfalfa even if the caller passes `corn_silage`.
- **Negative regression:** with no provenance, the caller crop is used but reported as a fallback.
- **Re-verified:** `markets.ts:772-784` still prefers `lot.storageQuality.cropId`, falls back to the caller crop only when provenance is absent, and returns `ignoredForageCrop` on a mismatch (source-verified). The underlying F23-01 defect is resolved; only the prompt note is stale.
- **Fix assessment:** Valid as written (documentation-only).

## H-02 (Low, source-verified)

- **File/symbol:** design map references (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md`).
- **Why:** these documents do not exist under `lat.md/` (glob returned no files), so the prompt's implementation map is stale.
- **Exact fix:** point the map at current files or restore the named documents.
- **Positive regression:** every named doc resolves.
- **Negative regression:** a missing doc is reported rather than silently ignored.
- **Re-verified:** a glob of `lat.md/*.md` still returns no `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` or `navigation.md` (source-verified). The current map uses `lat.md/architecture.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md`, which do exist.
- **Fix assessment:** Valid as written, but the stale text lives in the prompt, not in code; point the prompt at the existing files.

## H-03 (Low, source-verified)

- **File/symbol:** `src/farmbench/tools/registry/markets.ts#sell_forage` (`markets.ts:664-668`).
- **Why:** when `lotId` is omitted the handler sells the first inventory lot with the matching product and positive quantity, ignoring tested RFV, provenance and spoilage ordering. An agent can unintentionally sell an untested or more-spoiled lot. Also `registry-work-order-forage.ts:210-214` validates `storageId` even for `mow_forage`/`rake_forage`, where it is unused, so a bogus storage id on a mow returns `UNKNOWN_PRODUCT`.
- **Exact fix:** require `lotId` when more than one matching lot exists, or rank by tested RFV and prefer the least-spoiled lot; validate `storageId` only for `bale_forage`.
- **Positive regression:** with two hay lots, omitting `lotId` either selects the best-value lot or returns an `AMBIGUOUS_LOT` listing candidates.
- **Negative regression:** a `mow_forage` call with an unknown `storageId` still mows (storage is irrelevant) while `bale_forage` with the same id is refused.
- **Re-verified:** `markets.ts:664-668` still takes the first matching lot when `lotId` is omitted; `registry-work-order-forage.ts:210-214` still validates `storageId` before `createOperationWorkOrder` for every operation (source-verified).
- **Fix assessment:** Valid as written. Prefer requiring `lotId` when more than one candidate exists (the rank-by-RFV alternative silently changes which lot an agent sells); keep the two behaviours in one helper so `sell_forage` and any future forage outlet cannot drift.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| H-01 | Confirmed (Low, stale prompt note); underlying F23-01 resolved at `markets.ts:772-784` |
| H-02 | Confirmed (Low); named lat.md map files still absent |
| H-03 | Confirmed (Low); both the lot-selection and storageId claims reproduce |

Counts: 3 confirmed, 0 corrected, 0 invalidated, 0 new. Original verdict **Partially functional** -> enhanced **Partially functional** (unchanged).

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-HEAT-SPLIT` - Dome arming (5 hot days) decoupled from per-crop flowering heat-kill. Source: `engine/events.ts; engine/agronomy.ts; engine/calibrated-weather.ts`. Test: `tests/unit/engine/enh-heat-thresholds.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
