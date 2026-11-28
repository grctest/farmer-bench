# Stage 1 — Orientation

**Works.** Observation and finance reads expose membership, equity, haircut value and past patronage cash; caller-supplied overrides are rejected.

- `get_coop_status` returns `equityCents`, `equityValueCents`, `haircutPct`, `membershipShares`, `cashPatronageCents`, `capitalCallCents` (`src/farmbench/tools/registry/finance.ts:1391-1435`; **runtime-probed**: seed 1 before joining returned `equityCents:0, haircutPct:0.15`).
- `get_coop_equity` uses `coopEquityValueCents` (`finance.ts:1403`, `src/farmbench/engine/coop.ts:131-142`) so the displayed value is already haircut.
- Observation carries a `coopPatronage` slice with `cashPatronageCents`, `taxableIncomeCents`, `lastPatronageYearIndex`, `enablingTool: get_coop_status` (`src/farmbench/engine/observe-views.ts:1094-1102`) — **source-verified**.
- **runtime-probed**: `get_coop_equity` with `{"equityCents":99999999,"cashPct":0.99}` returned `VALIDATION_ERROR / must NOT have additional properties`; the agent cannot forge an equity balance.

**Broken / missing.** The slice reports only *past* cash and taxable income. It does not project `unpatronizedBushels`, `patronageDueCents`, a pending call amount/due date or a queued failure, so an agent cannot plan around an imminent cash outflow or expected distribution from `get_observation` alone.

**Fix.** Derive `patronageDueCents = coopPatronageCents((deliveredBushels ?? 0) - (patronizedBushels ?? 0))` and pending call terms from `coopCapitalCallTerms` (`coop-system.ts:89-104`), add both to `slices.coopPatronage` with `enablingTool` values (`get_coop_status`, `pay_coop_call`). See finding F-03.

Grounding: `lat.md/community-welfare.md#Cooperatives`, `lat.md/finance.md`, `lat.md/agent-readiness.md`.
