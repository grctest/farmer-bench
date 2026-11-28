# Stage 3 — NAV haircut

**Works (source-verified).** `coopEquityValueCents(equityCents, haircutPct = COOP_EQUITY_HAIRCUT_PCT)` (`src/farmbench/engine/coop.ts:131-142`) returns `equity * (1 - 0.15)` with a non-negative floor. `COOP_EQUITY_HAIRCUT_PCT = 0.15` is declared at `coop.ts:17`.

Live callers reach the score and every read surface:

- NAV fold: `defaultPricers.coopEquity = (state) => coopEquityValueCents(...equityCents ?? 0)` (`src/farmbench/engine/scoring.ts:22,175-177`) — the haircut reaches scored NAV, not just a display.
- Observation: `observe.ts:29,2624` values the co-op block through the same helper.
- Tools: `get_coop_equity` (`tools/registry/finance.ts:27,1403`) and `get_coop_status` read via `coopEquityFromState` (`coop.ts:145-161`), which calls the helper at `:157`.
- `lat.md/scoring.md` documents NAV as the outcome basis.

**runtime-probed**: seed 1 `get_coop_status` returned `haircutPct:0.15` with `equityValueCents:0` before joining; after `join_coop` the tool reports `shares:1, costCents:100000, equityCents:100000`, so the haircut basis moves with real state.

**Broken / missing.** No finding in this stage. The suspected seam (haircut never applied where NAV is computed) is **resolved**: `scoring.ts` is a live caller.

**Fix.** None. Preserve the single pricer binding so a future NAV path cannot price co-op equity at face value.

Grounding: `lat.md/scoring.md#NAV and outcomes`, `lat.md/finance.md`, `lat.md/community-welfare.md#Cooperatives`.
