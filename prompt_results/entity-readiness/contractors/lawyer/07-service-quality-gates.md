# 07 — Service quality and gates

**Stage result: Partially functional** (source-verified; no runtime probe).

The accuracy/bias draw is genuinely applied, and a low roll degrades confidence and can turn a review into `blocked`. The gate is real on three sale tools. However: a well-written brief (quality 1.0) can never produce `blocked` for the lawyer, the intermediate `downgraded` verdict is never consumed, the gate is missing on the primary spot/elevator outlets, and the recovery tool advertised for `seek_second_opinion` does not clear a blocked review.

## Evidence matrix

| Check | Result | Evidence class | Source |
|---|---|---|---|
| Draw applied on `consult.reliability` | `uniform(seed, 'consult.reliability', clock.day, 'reply:'+id, 0)` | source-verified | `src/farmbench/engine/consultation.ts:650` |
| Low roll degrades | confidence = `round3((accuracy*briefQuality − bias + (draw−0.5)*0.2))`, clamped 0.3–1.0 | source-verified | `src/farmbench/engine/consultation.ts:659` |
| Quality threshold also affects verdict | brief quality = `clamp(0.5, 1, 0.6 + len/200)`; a 12-char brief → 0.66 → confidence 0.42–0.62 → often `blocked` | source-verified | `src/farmbench/engine/consultation.ts:530`, `:134` |
| Full brief can block? | no — min confidence 0.71, so `blocked` is unreachable for the lawyer when briefQuality = 1.0 | source-verified | `src/farmbench/engine/consultation.ts:659`, `:134` |
| Sale gate with real effect | `blocked` → `CONTRACT_REVIEW_REQUIRED` on `sell_product`/`sell_forage`/`sell_direct`; `stale` → `CONSULT_STALE` | source-verified | `src/farmbench/engine/consultation.ts:1538`; `src/farmbench/tools/registry/markets.ts:194`, `:1219`, `:1494`; `src/farmbench/tools/registry/market-channels.ts:535` |
| `downgraded` consumed? | no — no caller reads it; `contractReviewBlock` only tests `blocked` and `stale` | source-verified | `src/farmbench/engine/consultation.ts:1545`, `:1552` |
| Suggestion changes the gate? | no — aside from the `seek_second_opinion` branch folded into `blocked`, the confident suggestions (`treat`/`change_plan`/`investigate`/`no_action`) do not change `contractReviewBlock` | source-verified | `src/farmbench/engine/consultation.ts:134`, `:1538` || Secondary outlet guard is live? | `lotSettlementGuard` has a `consent` branch but no caller passes `consent: true` | source-verified | `src/farmbench/tools/settlement-guard.ts:114`; callers all pass `consent: false` or omit it |
| Recovery tool | `resolve_second_opinion` sets `secondOpinion.cleared` but `contractReviewFor`/`contractReviewBlock` ignore `secondOpinion` | source-verified | `src/farmbench/engine/consultation.ts:1243`, `:1504`, `:1538` |
| Enabling tool for a contract suggestion | `consultEnablingTool` has no contract branch; contract suggestions map to crop tools (`spray_field`, `record_crop_plan`, `scout_field`) | source-verified | `src/farmbench/engine/consultation.ts:1353` |

## Complete trace

- **Exposed:** `manage_consultation` status returns `contractReview`, `confidence`, `suggestion`, `enablingTool`.
- **Reachable:** book with a brief of 12–4000 characters.
- **Executed:** at reply, the RNG draw (stream `consult.reliability`) sets confidence, then `contractReviewVerdict` gives `blocked`/`downgraded`/`clear`; for `topic === 'contract'` the verdict is persisted on the record.
- **Effective:** for a short brief a low draw yields `blocked` and `CONTRACT_REVIEW_REQUIRED` on the gated sale tools. For a full brief the same draw only yields `downgraded` 20% of the time (no effect) or `clear` 80% (no effect).
- **Observable/recoverable:** the ready alert's `enablingTool` for `treat`/`change_plan`/`investigate` on a contract consult names a crop tool, not a contract tool (LAW-11). For `seek_second_opinion` the enabling tool is `manage_consultation action=resolve_second_opinion`, which cannot change the persisted `blocked` verdict (LAW-10).
- **Settled/durable:** the verdict is persisted as a string on the record and survives a tick and the year boundary until a new contract review resolves.

## Verdict

The quality draw and the `blocked` gate are real, but the gate is incomplete (not on the main sale paths), the `downgraded` outcome is inert, the recovery path is broken and the contract advice points at crop tools. **Partially functional.**
