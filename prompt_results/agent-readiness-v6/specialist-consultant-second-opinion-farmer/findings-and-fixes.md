# Findings and fixes - specialist-consultant second-opinion farmer

Source-only audit; no runtime probe. Prompt ids F111-01 and F111-04 are retained because current source still supports them.

## F111-01 (Medium) - Second opinion is narrow and can clear from a free bulletin

- Claim (source-verified): `resolveSecondOpinion` (`src/farmbench/engine/consultation.ts:1084`) only accepts requests whose specialist/topic pair appears in `SECOND_OPINION_TOPICS` (`:1068`, checked at `:1097`), so most specialists cannot be reconciled. With no `secondId`, it draws confidence from `adviceSource('extension_bulletin')` (`:1101`) and can set `cleared` without a second paid reply.
- Effect: "second opinion" does not always mean a second opinion was bought; a zero-cost bulletin can clear a decision, and the reconciler covers only the mapped pairs.
- Fix: in `resolveSecondOpinion`, require a delivered second consultation for the `cleared` verdict (or label the bulletin branch `cleared: false, reconciled: false`), and extend `SECOND_OPINION_TOPICS` from `SPECIALISTS` metadata rather than a two-entry literal.
- Positive regression: two paid replies on the same topic reconcile to the lower confidence; no `secondId` yields an explicit non-cleared bulletin read.
- Negative regression: a stale second reply cannot clear; an unmapped specialist returns `PRECONDITION_FAILED` with the supported topics listed.

## F111-04 (Medium) - Contract-review gate missing from `sell_spot` and `settle_elevator`

- Claim (source-verified): `contractReviewBlock` (`src/farmbench/engine/consultation.ts:1355`) is called in `src/farmbench/tools/registry/markets.ts:181,765,1002` and `market-channels.ts:502`, but no call site exists in `markets-tool-sell-spot.ts` or `logistics.ts`.
- Effect: an agent can avoid the review gate by routing grain through the two highest-volume outlets, so the gate is not uniform across sale outlets (the "Effective" gate fails).
- Fix: call `contractReviewBlock(state)` in `sellSpotToolEntries` and the `settle_elevator` handler before cash/inventory settlement, forwarding `code`/`enablingTool`/`reason` exactly as `sell_product` does.
- Positive regression: with a stale review, `sell_spot` and `settle_elevator` refuse with the same code and enabling tool as `sell_product`.
- Negative regression: with no review on record (neutral path) both outlets settle normally, and a fresh review clears all four outlets.
