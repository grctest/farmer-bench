# Stage 6 — NAV aggregation

**Question.** Is the structures bucket realizable through a tool? **Verdict: YES.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `collectRawSums` (`src/farmbench/engine/scoring.ts:535`) sums structures via `structureNavBasisCents` (`:559-565`; helper `:276-282` uses stamped `fullResaleValueCents` else booked resale), plus infrastructure/manure facility sub-buckets (`:557-565`).
- `[SV]` `sell_structure` prices from the same full-condition basis (`structures.ts:126` -> `machinery.ts:420`), so the bucket is realizable, and `sell_land` realizes the land bucket (`leases.ts:739`).
- `[SV]` `assembleNav` applies the structures haircut at `scoring.ts:662`.

**Finding (LOW).** The infrastructure/manure-facility additions to the structures bucket (`:557-565`) have no dedicated sale tool in `structures.ts`; they are realized indirectly via the parent records or not at all. **Fix:** document which tool realizes each sub-bucket or add a disposal route.
