# 114 — Verification (no runtime re-probe)

## Hard-limit compliance

- No bash/shell, tests, lint, typecheck, `lat check`, scripts, or providers.
- Tools used: read/glob/grep/`lat_locate` only; writes only under
  `prompt_results/agent-readiness-v6/reputation-as-collateral-farmer/`.
- Runtime **NOT re-probed**; no dispatcher/tick success claimed.
- `lat_locate` returned no matches for the §1 headings; direct reads used.

## §1 design docs read

- `README.md`, `CHANGELOG.md` — full.
- `lat.md/community-welfare.md` (Counterparty reputation `:37-45`, Community
  standing `:9-27`), `lat.md/compliance-trade.md` (Chain audit `:57-63`,
  Finance/certification/program authority `:105-113`),
  `lat.md/marketing-channels.md` (Direct channels `:23-30`, Elevator and
  freight `:63-69`),
  `lat.md/finance.md` (incl. "reputation applies once per ticket" `:79`),
  `lat.md/finance-night.md`, `lat.md/events-markets.md`,
  `lat.md/runner-scripts.md`, `lat.md/crop-operations.md`,
  `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`.
- §1-named `agent-readiness.md`/`remediation-state.md`/
  `code-quality-improvements.md`/`navigation.md` absent from `lat.md/` direct
  listing. Remaining direct `lat.md/*.md` files not all read line-by-line.

## Symbol existence + caller grep (source-verified)

| Symbol | Defined | Live callers |
|---|---|---|
| `counterpartyReputationMultipliers` | `reputation.ts:189` | `buyer-standing.ts:105`, `consultation.ts:1537,1549,1563` |
| `buyerStandingBlock` | `buyer-standing.ts:148` | sell-spot `:177,298`; logistics `:1511`; market-channels `:427`; markets `:159,1191`; community co-op `:560`; market-system limit `:1412`; contracts Night `:1045` |
| `regulatorComplianceFactor` | `buyer-standing.ts:82` | `getBuyerStanding:119` (quote/observation paths; dropped at settlement — REP-03) |
| `recordDefaultReputation` | `reputation.ts:266` | `marketing-contracts.ts:967,1314`; `credit.ts:545` |
| `REPUTATION_TRUSTED_MIN_SCORE` / `regulatorStandingView` | `reputation.ts:96,461` | band `:101`; observation `observe-views.ts:4108` (prompt note confirmed) |
| `requestConsultation` | `consultation.ts:306` | `commands.ts:135`, registry `consultation.ts:157,334` |
| `reputationServiceFeeMultiplier` | `reputation.ts:127` | consultation vet `:404`, animal-care `:1546` |
| `computeNav` | `scoring.ts:782` | NAV reads; buyer reputation has no bucket there (stage 5) |

Registry plumbing verified in source: `TOOL_REGISTRY`/`providerVisibleTools`/
`exportToolSchemas` (`registry.ts:584,771,837`), dispatcher validation +
post-handler invariants (`dispatcher.ts:1362-1363,1673-1690`),
`assertReputation` bounds (`invariants-community.ts:196-228`).

## Source-derived arithmetic

- Price multiplier: 0.95 (score 0) → 1.00 (50) → 1.05 (100); terms:
  0.90 → 1.00 → 1.10; service fee: 1.05 → 1.00 → 0.95.
- Regulator factor: `1 + (price(reg)−1)×0.25` ∈ [0.9875, 1.0125].
- Elevator stack at 100: 1.05×1.10 = 1.155 (REP-03); spot: 1.05.
- Appeal economics: 25,000c fee for +30 reputation (−1 default, −violations,
  blacklist removal) — stage 4/5 trace.
- Landlord NAV bucket: (score−50)×400c ∈ [−20,000, +20,000]c.

## Not verified / limits

- No sale, consultation, contractor hire, or appeal was invoked; all fee/
  price effects are source-traced, and the REP-03 stack is arithmetic on the
  two traced multiplications, not a probed settlement.
- Contractor fee effect traced through the quote helper
  (`contractorAdjustedRemainingPct` → `contractorRate`); every hire branch
  (immediate vs booked) was not exhaustively re-traced.
- Whether blended score <15 without a list entry is reachable in a standard
  365-day seed-7919 run is not claimed; REP-04's mismatch is structural
  (types of blacklist vs precondition types).
