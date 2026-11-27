# Stage 8 — Settlement and evidence

**Question.** Does a fixed-seed year show value landing in cash/NAV? **Verdict: SOURCE-VERIFIED; NO PROBE.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` Chain: `leases.ts:826-866` (quote/gain/costs) -> `:868-913` (cash, land/field removal) -> `scoring.ts:559-565,662` (NAV). Structure chain: `structures.ts:120-198` -> `machinery.ts:420` -> `scoring.ts:276-282`.
- `[SV]` `src/farmbench/runner/scripted.ts:1263` scripts `sell_land` with `p7-owned-parcel`; `docs/reference/scripted-year-baseline.json` carries reference outcomes. Committed artifacts, not a probe here.

`[RP]` Not run: no `--seed 1` land/structure sale year. **Fix:** script a cleared parcel sale and a `sell_structure` sale, asserting cash, `professional_fees`, `other_income`, parcel/structure removal and NAV deltas.
