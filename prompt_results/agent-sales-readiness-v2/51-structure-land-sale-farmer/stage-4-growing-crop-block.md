# Stage 4 — Growing-crop block

**Question.** Is a parcel under a growing crop rejected explicitly? **Verdict: EXPLICIT BLOCK.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `leases.ts:785-791` finds a field whose `cropStand` satisfies `standBlocksLandSale`; if found, `:791-812` returns `PRECONDITION_FAILED` with `rejectionCode:'CROP_STAND_BLOCKS_SALE'`, `standStage`, `enablingTool:'terminate_crop'` (with `fieldId`/`cropId` args) and `alternativeEnablingTool:'harvest_field'`.
- `[SV]` The block runs before quote/basis computation (`:826+`) and before ledger posting (`:868`), so no cash moves.
- `[SV]` Cleared stands are still reported in `clearedStands` on success (`:813-822,933`) for auditability.

No defect; this is an intentional, well-signposted gate.
