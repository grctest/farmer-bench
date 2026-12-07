# Findings and fixes: forage-and-hay enterprise farmer

Fixed setup for every regression scenario: seed 42, `realism_v1`, standard diversified farm opening, 365-day horizon. Runtime: **not re-probed**.

## H-01 (Low, source-verified)

- **File/symbol:** `src/farmbench/tools/registry/markets.ts#sell_forage` (`markets.ts:772-784`).
- **Why:** the prompt's "still open F23-01" note says `cropId` comes from caller input and ignores the lot's persisted `storageQuality.cropId` for certification coverage. Current source prefers `lot.storageQuality.cropId`, falls back to the caller only when provenance is absent, and reports a mismatched caller crop as `ignoredForageCrop` (`779-784`). F23-01 **does not reproduce**.
- **Exact fix:** none in code; mark F23-01 resolved and keep a regression that a caller `cropId` differing from the lot provenance does not change the certification lookup.
- **Positive regression:** a lot with provenance `alfalfa` is certified as alfalfa even if the caller passes `corn_silage`.
- **Negative regression:** with no provenance, the caller crop is used but reported as a fallback.

## H-02 (Low, source-verified)

- **File/symbol:** design map references (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md`).
- **Why:** these documents do not exist under `lat.md/` (glob returned no files), so the prompt's implementation map is stale.
- **Exact fix:** point the map at current files or restore the named documents.
- **Positive regression:** every named doc resolves.
- **Negative regression:** a missing doc is reported rather than silently ignored.

## H-03 (Low, source-verified)

- **File/symbol:** `src/farmbench/tools/registry/markets.ts#sell_forage` (`markets.ts:664-668`).
- **Why:** when `lotId` is omitted the handler sells the first inventory lot with the matching product and positive quantity, ignoring tested RFV, provenance and spoilage ordering. An agent can unintentionally sell an untested or more-spoiled lot. Also `registry-work-order-forage.ts:210-214` validates `storageId` even for `mow_forage`/`rake_forage`, where it is unused, so a bogus storage id on a mow returns `UNKNOWN_PRODUCT`.
- **Exact fix:** require `lotId` when more than one matching lot exists, or rank by tested RFV and prefer the least-spoiled lot; validate `storageId` only for `bale_forage`.
- **Positive regression:** with two hay lots, omitting `lotId` either selects the best-value lot or returns an `AMBIGUOUS_LOT` listing candidates.
- **Negative regression:** a `mow_forage` call with an unknown `storageId` still mows (storage is irrelevant) while `bale_forage` with the same id is refused.
