# Stage 1 — Orientation

**Verdict: works.** Enrolled enterprises, credit balances, verification status and NAV treatment are observable with enabling tools. **[source-verified]**

**Design intent.** `lat.md/marketing-channels.md#Ecosystem markets` expects enrollment/verification status to be readable; `lat.md/validity.md` expects settled vs off-balance-sheet value to be distinguished.

**Current source trace.**
- `tools/registry/advanced-systems.ts` registers `enroll_ecosystem_market` (~1385), `verify_ecosystem_credits` (~1514) and `settle_ecosystem_credits` (~1596); `tools/registry/programs.ts` adds a season-enrollment option and `cancel_ecosystem_enrollment`. All have fallback schema keys. **[committed-artifact]**
- `tools/registry/advanced-systems.ts:250` reports `ecosystemNavCents(record, program)` per record; `engine/scoring.ts:154` computes catalog value via `ecosystemCreditsNavCents(state, programs)`.
- `tools/registry/observability.ts` exposes `nav.ecosystemCredits ?? nav.ecosystemCreditsNavCents ?? 0`. **[source-verified]**

**Runtime probe.** Not run for stateful observation; accrual/NAV helpers probed in stages 3 and 6. **[source-verified]**

**What works / gaps.** Status and NAV are exposed. Gap: the read path exposes a NAV number but not the underlying `status`, `creditsIssued`, `note:'credits settled'`, term-end dates or settlement quote that determine whether it is book value or cash. **[source-verified]**

**Fix (Low).** Include `status`, `creditsIssued`, `note`, `endsYearIndex/endsDay` and `settlementQuoteCents` in the ecosystem status view.
