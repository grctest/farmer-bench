# Stage 8 — Evidence and settlement

**Question:** over a fixed-seed 365-day year, does the trust signal drive real decisions, or is the mechanic cosmetic?

**Source-verified assessment (no runtime probe — `bun` unavailable).**

- **Trust signal:** live and observable in every `get_observation` result via seven `RumourItem`s with published `confidence`, `tag`, `observedDay`, `claimDay` and `stale` fields (`registry/observe.ts:317`, `info-network.ts:208-232`).
- **Event flags:** live via `attend_event`, persisted in `knowledgeFlags`, consumed by `get_advice` at `info-advice.ts:452`, and able to move a bounded sale price through the staged-signal path.
- **Staleness inert:** `seededBriefingRumours(seed, yearIndex, observedDay, claimDay = observedDay)` defaults `claimDay` to `observedDay`. Its only live caller passes three arguments, so `stale = observedDay - claimDay > 2` is always false. A briefing rumour can therefore never be flagged stale even late in the season. This makes the published `stale` field cosmetic in the deployed path.
- **Semantic mismatch:** the named reductions in `KNOWLEDGE_FLAG_REDUCTION` do not reach their named risk authorities (stage 6).

**Verdict:** not cosmetic overall — trust and flags are live — but two seams undercut the contract. **Fix:** pass a real `claimDay` (e.g. seeded 0–3 days behind `observedDay`) into `seededBriefingRumours` from `get_observation`, and wire flag reductions to named risk paths.
