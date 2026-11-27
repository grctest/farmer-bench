# Agritourism season revenue farmer — agentic readiness audit

Audit of one narrow sales lens: seasonal offerings, headcount gating, the non-crop policy requirement, standing-scaled gross and separate labour postings produce real agritourism cash. Out of scope: home life, other tech trees.

## Scope and method

- Grounded in `lat.md/enterprise-economics#Diversified enterprises`, `lat.md/enterprise-economics#Upkeep, insurance, and lending`, `lat.md/enterprise-economics#Ancillary income`, `lat.md/finance#Ledger`, `lat.md/community-welfare#Community standing`, `lat.md/simulation#Phase clock`, and root `README.md`.
- All cited symbols traced across `src/farmbench/**/*.ts` with retry; catalog/tool reads direct. The `--seed 1` CLI probe was attempted five times and blocked each time by injected `EIO`; no ledger delta observed or claimed.

## Verdict

**Works.** `hostAgritourism` is a real gated action with season, per-offering and daily caps, a persisted non-crop policy check above 20 heads, engine-derived standing-scaled gross, and two separate balanced ledger postings (revenue and labour). Gaps are citation drift (`ownerHourConflict` is not on this path) and lack of a runtime probe.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Status tool exposes offerings, season, gates and policy requirement. |
| 2. Gates | [stage-2-gates.md](stage-2-gates.md) | Out-of-season, >20 heads without encoded policy, and cap breaches refused. |
| 3. Engine-authoritative gross | [stage-3-engine-authoritative-gross.md](stage-3-engine-authoritative-gross.md) | Gross from published price × heads × standing; caller rate/heads bounded. |
| 4. Separate postings | [stage-4-separate-postings.md](stage-4-separate-postings.md) | Revenue and labour post as distinct balanced entries. |
| 5. Outcome | [stage-5-outcome.md](stage-5-outcome.md) | Code shows cash/NAV/standing; fixed-seed probe blocked. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-04. |

## Cross-cutting facts

- `AGRITOURISM_OFFERINGS` (`engine/diversified-enterprises.ts:30-71`): `u_pick` 1,800c/head, season 150–280, 60 heads; `farm_tours` 1,200c, 90–300, 40 heads; `school_visits` 900c, 120–270, 30 heads; `harvest_dinner` 5,500c, 220–320, 24 heads.
- `hostAgritourism` (`:422-556`) gates on headcount, season, `nonCropCoverageForAgritourism` (`engine/programs.ts:838-858`, decodes persisted policy from `programsState.applications`), daily 80-head/8-owner-hour caps (`:260,262`), 40-event cap, and cash for labour.
- Gross = `pricePerHeadCents × heads × clamp(0.9 + standing/1000, 0.8, 1.2)` (`:488-492`), with standing from `state.neighbours?.[0]?.standing ?? 100`.
- Ledger: `cash` debit / `other_income` credit for revenue (`:499-511`); `custom_work` debit / `cash` credit for labour (`:512-524`); standing adjusted via `adjustNeighbourStanding` (`:525-530`).
- Tool `offer_agritourism` (`tools/registry/diversification.ts:96-129`; registered `tools/registry.ts:32,187`).
- `ownerHourConflict` (`engine/ancillary-income.ts:88-95`) callers are `tools/registry/finance.ts:2099` and `engine/custom-job-market.ts:381` — **not** `hostAgritourism` (F-01).
