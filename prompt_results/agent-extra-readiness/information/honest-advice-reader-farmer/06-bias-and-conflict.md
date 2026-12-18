# Stage 6 — Bias and conflict

**Question:** do the bias/conflict/quality helpers only adjust opinion, or do they leak a ground-truth value?

## What works

- `src/farmbench/engine/info-network.ts#adviceBiasScore` is `clamp(accuracy - bias, 0, 1)` (`info-network.ts:471–476`); `#adviceConflictDiscount` is `0.9` for `sellsRecommendation` sources and `1` otherwise (`info-network.ts:479–482`); `#adviceQualityMultiplier` folds both into a 0.15..1 multiplier (`info-network.ts:490–498`). None returns or embeds a truth value.
- Live callers (all source-verified): `adviceQualityMultiplier` → `info-advice.ts:566` (fidelity chain) and `src/farmbench/engine/quote.ts:73` (dealer quote fidelity); `adviceBiasScore`/`adviceConflictDiscount` → `adviceQualityMultiplier` (`info-network.ts:492–493`); `adjustedRiskRate` → `info-advice.ts:567`; `attendEvent` → `registry/info-events.ts:87`; `seededBriefingRumours` → `registry/observe.ts:351`; `townBoardRumours` → `src/_elysia/app/src/sessions/observation.ts:3790`. Every docs-named helper except one has a live caller.
- Bias enters `adviceObservation` only as a multiplicative shift `truth*(1+bias)` (`info-network.ts:444–445`) — an opinion distortion, not a disclosure. The dealer recommender (`engine/equipment-advice.ts#dealerEquipmentRecommendation`) derives new/used from published bias/fidelity over catalog stock and never buys anything or reveals truth.

## What is broken or missing

- Nothing in the three quality helpers themselves; their exact-recovery consequence comes only from the shared-noise path in Stage 5 (F2).
- **F7 (LOW): `src/farmbench/engine/info-network.ts#rumourTruthRate` has no live caller.** It is a `@deprecated` alias of `clampRumourDraw` (`info-network.ts:156–157`), referenced only by public re-exports (`public/engine.ts:782`, `public/engine-misc.ts:94`); a repo-wide call-site search finds no invocation. `lat.md/information-programs.md#Advice and rumours` still describes it as the function that "sets truth frequency", which no longer matches its behavior (a 0..1 clamp used only by `rumourItem`, `info-network.ts:246`). Recorded because the prompt requires flagging a published, docs-named helper with no caller. It does not itself leak truth.

## Evidence / live-caller chain

- `info-network.ts:471–498` with callers at `info-advice.ts:566`, `quote.ts:73`; `rumourTruthRate` alias at `info-network.ts:156–157` with call-site search result. All source-verified.
- No fixed-seed dispatcher probe was run; runtime behavior was not re-probed.
