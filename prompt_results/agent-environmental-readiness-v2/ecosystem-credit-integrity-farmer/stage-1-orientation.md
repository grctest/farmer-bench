# Stage 1 — Orientation

**Verdict: Works.** Enrolled enterprises, credit balances, verification status, expiry and NAV treatment are observable with enabling tools.

**Design intent.** `lat.md/marketing-channels.md` expects enrollment/verification status to be readable; `lat.md/validity.md` expects settled vs off-balance-sheet value to be distinguished.

**Source-verified trace (S).**
- `tools/registry/advanced-systems.ts` registers `enroll_ecosystem_market` (`:1385`), `verify_ecosystem_credits` (`:1514`) and `settle_ecosystem_credits` (`:1596`); `tools/registry/programs.ts` adds `enroll_ecosystem_market_season` (`:776`) and `cancel_ecosystem_enrollment` (`:908`). Fallback schema keys for all five exist in `tools/input-schema-fallbacks.json`.
- `tools/registry/advanced-systems.ts:250` reports `ecosystemNavCents(record, program)` per record; `engine/scoring.ts:154` computes catalog value via `ecosystemCreditsNavCents(state, programs)`.
- `engine/observability.ts`/`observe.ts` expose NAV buckets; `tools/registry/observability.ts:1228` reads `nav.ecosystemCredits ?? nav.ecosystemCreditsNavCents ?? 0`.

**Runtime probe (R).** Not run for stateful observation; pure NAV/accrual helpers probed in stages 3/6.

**What works / gaps.** Status and NAV are exposed. Gap: the read path exposes a NAV number but not the underlying `practiceVerified`/`note:'credits settled'` state that determines whether it is book value or settled cash.

**Fix.** Include `status`, `creditsIssued`, `note`, `endsYearIndex/endsDay` and `settlementQuoteCents` in the ecosystem status view (`tools/registry/advanced-systems.ts:250`, `engine/observe-views.ts`).
