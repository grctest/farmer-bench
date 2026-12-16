# Verification - `farm_lender`

- Seed `farmbench-audit-farm-lender-01`, ruleset `standard`, opening `default home-place farm`, horizon 365 days.
- All `src/farmbench/...ts#symbol` citations in the prompt were resolved against the current tree (file exists; symbol exists, exported or private as noted).
- Anchors: Named lenders and real engine: `src/farmbench/catalog/data/realism/lenders.json` + `src/farmbench/engine/lender.ts` | Review window and deadlines: `REVIEW_WINDOW_OPEN_DAY = 1`, `REVIEW_WINDOW_CLOSE_DAY = 30`, `OPERATING_LINE_DUE_DAY = 275`, `COVENANT_CHECK_DAY = 306`, `CURE_WINDOW_DAYS = 7` (`src/farmbench/engine/lender.ts:34-96`) | Package and covenants: `LENDER_PACKAGE_DOCUMENTS` (`:59-69`) and `LENDER_COVENANTS` (`:72-83`) with `COVENANT_THRESHOLDS` (`:86`) | Advice source: `farm_lender` advice 0.72/0.15/0c/2d/0.5h (`src/farmbench/engine/info-network.ts:86-94`)
- Runtime not re-probed.
- Not run: `bun test`, the full check chain, a live model provider, or a fixed-seed dispatcher probe. Runtime behavior is marked not re-probed.
