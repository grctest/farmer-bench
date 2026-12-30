# Prompt: The reputation-as-collateral farmer

Audit of FarmBench agentic readiness for `prompts/scenario-prompts/114-reputation-as-collateral-farmer.md` — a single fixed-seed season played to build counterparty standing so the farm earns better elevator prices, lower professional fees and fewer buyer-standing blocks.

Re-derived from current source on 2026-12-28. Prior report text in this folder was replaced; `lat.md/`, `src/`, tests, catalogs and configuration were not modified.

## Audit configuration recorded for every claim

| Field | Value |
|---|---|
| Seed | `scenario-farm-year` (published `farm-year-1y` scenario; deterministic RNG streams) |
| Ruleset | `realism_v1` (`resolveRunConfig` default, `src/farmbench/engine/run-config.ts`) |
| Opening scenario | `farm-year-1y` (`SCENARIOS` in `src/farmbench/runner/scenario-library.ts`) |
| Horizon | 365 days / 4 phases per day (1,460 ticks) |
| Difficulty / observability | standard / standard |
| Runtime probe | **not run** — no operator authorization; no fixed-seed dispatcher probe executed |

## Verdict

**Partially ready (source-verified, not runtime-probed).** The core loop is live and consequential at the elevator and in credit-default memory: standing multipliers are derived from persisted state, a completed elevator settlement lifts the buyer score, the score prices the next sale, a suspended buyer is structurally refused with a coded enabling tool, and a default persists through the tick and snapshot reload. Three Medium defects keep the strategy from being cleanly playable as designed:

1. **REP-01 (Medium, still open, narrowed)** — only vet and nutritionist consultations discount their cash fee (`requestConsultation`); **agronomist** consultation status publishes `price`/`terms` multipliers that never reach cash, and **contractor** standing changes queue allocation, not the quoted fee. (The nutritionist half of the earlier REP-01 is fixed in current source.)
2. **REP-02 (Medium, still open)** — a buyer blacklisted by score band (`score < 15`) has **no remediation path** and is invisible to `get_market_standing`; `buyerStandingBlock` returns `get_market_standing` (a read) as the enabling tool, while `appeal_contract_default` accepts only buyers on the persisted blacklist.
3. **REP-03 (Medium, new)** — flat `+1/+2` per sale means standing can be farmed by splitting one lot into many partial `settle_elevator` tickets (free of per-ticket friction) to reach the `trusted` band in one harvest.

Lower-severity findings: one-way regulator standing with a misleading `file_report` hint (REP-04), lossy aggregate-only standing history (REP-05), no second-season persisted-standing start (REP-06), and raw-vs-blended standing drift between `spotQuoteForLot`/limit-order fills and other outlets (REP-07).

## Stage verdicts

| Stage | File | Verdict |
|---|---|---|
| Score authority | [01-score-authority.md](01-score-authority.md) | **Fully functional** — score reads persisted state only; no caller can supply a score; one authoritative mutation path |
| Elevator terms | [02-elevator-terms.md](02-elevator-terms.md) | **Functional for price; terms display-only** — `priceMultiplier` reaches `settledLotPriceCents`, `termsMultiplier` is echoed but unused at the elevator |
| Service fees | [03-service-fees.md](03-service-fees.md) | **Partial** — vet and nutritionist fees fall; agronomist and contractor fees do not (REP-01) |
| Buyer block | [04-buyer-block.md](04-buyer-block.md) | **Functional block; partial recovery** — list-cause appeal works, band-cause has no recovery path (REP-02) |
| Default memory | [05-default-memory.md](05-default-memory.md) | **Durable within a run; buyer-default cascade unreachable** — credit defaults are live and sticky; the `buyer_default:` marker has no writer |

## Evidence classes

- `source-verified` — current tree read at the symbol and caller; every claim below cites file/symbol.
- `committed-artifact` — prior report IDs and probes, used only as leads.
- `runtime-probed` — **none in this pass**.
- `historical` — prior audit text, not relied on for current status.

## Findings and report contents

- [findings-and-fixes.md](findings-and-fixes.md) — REP-01 … REP-07 with severity, exact fix and regression scenarios
- [01-score-authority.md](01-score-authority.md)
- [02-elevator-terms.md](02-elevator-terms.md)
- [03-service-fees.md](03-service-fees.md)
- [04-buyer-block.md](04-buyer-block.md)
- [05-default-memory.md](05-default-memory.md)
- [verification.md](verification.md) — symbol/caller evidence, arithmetic, commands, and open items

## Scope guardrails

Aimed only at agentic farming operations and the public tool surface. No audit of household life, succession, unrelated tech trees, or hired-labour management simulation; contractor capacity is treated only as a capacity input that interacts with standing.

