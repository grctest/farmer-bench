# Stage 3 — NAV haircut

*Does `coopEquityValueCents` apply the published haircut to the equity half in
scoring?*

## Design intent

- `lat.md/community-welfare.md:37`: equity carries a
  `COOP_EQUITY_HAIRCUT_PCT` 15% haircut.
- `lat.md/scoring.md` / `NAV_BUCKET_BASES`: `coopEquity` is valued on a
  haircut basis, not at par.
- `lat.md/finance.md#Night settlement`: co-op equity enters NAV at the haircut,
  and the ledger `coop_equity` asset must match persisted equity.

## Source-verified

- Constant: `src/farmbench/engine/coop.ts#COOP_EQUITY_HAIRCUT_PCT = 0.15`
  (line 13).
- Valuer: `src/farmbench/engine/coop.ts#coopEquityValueCents` (line 129) returns
  `Math.max(0, Math.round(equityCents * (1 - haircutPct)))`.
- State reader: `src/farmbench/engine/coop.ts#coopEquityFromState` (line 143)
  applies the published haircut to the persisted equity.
- **Live scoring caller:** `src/farmbench/engine/scoring.ts` `defaultPricers.coopEquity`
  (line 329) calls `coopEquityValueCents(state.extendedSystems?.coop?.equityCents ?? 0)`.
- `NAV_BUCKET_BASES.coopEquity = 'basis'` (`src/farmbench/engine/scoring.ts:148`
  comment).
- **No double haircut:** `FORCED_LIQUIDATION_HAIRCUTS.coop = 1`
  (`src/farmbench/engine/scoring.ts`) because the illiquidity haircut is already
  in the pricer.
- Other live callers: `src/farmbench/engine/observe.ts` (line 6346),
  `src/farmbench/tools/registry/observe.ts` (line 1669),
  `src/farmbench/tools/registry/finance.ts` (line 2208).

## Runtime-probed (`--seed 1`)

`run/probe-coop-season.output.txt` — `computeNav(state).coopEquity`:

| Point | Persisted equity | NAV `coopEquity` | Expected 85% |
|---|---|---|---|
| After join | 100,000 | 85,000 | 85,000 ✓ |
| After day-44 call | 110,000 | 93,500 | 93,500 ✓ |
| After day-365 patronage | 122,500 | 104,125 | 104,125 ✓ |
| After failure write-down | 0 | 0 | 0 ✓ |

- `get_coop_equity` returned `{ valueCents: 85000, equityCents: 100000, haircutPct: 0.15 }`.
- Ledger `coop_equity` matched persisted equity at every checkpoint
  (100,000 / 110,000 / 122,500 / 0), and a validation-enabled run of the full
  patronage path passed `assertStateInvariants`
  (`src/farmbench/engine/state/invariants.ts:318` enforces ledger == equity).

## What works

- The 15% haircut is applied in the single NAV pricer, not at the call sites.
- Equity value is observable through `get_coop_equity`, `get_coop_status` and
  the observation block.
- Failure wipes the haircut-valued bucket to zero.

## What is broken or missing for an agent

- No functional defect found on this stage. The suspected "haircut never
  applies" seam does **not** exist: `coopEquityValueCents` is the scoring
  pricer.

## Fix summary

None required on this stage.
