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

**Ready (implemented and verified).** All seven open findings (REP-01 … REP-07) are implemented at the root cause and verified by the targeted regression suite `tests/unit/agent-readiness-v6-reputation-as-collateral-farmer.test.ts` (21 pass). The core loop is live and consequential at the elevator and in credit-default memory: standing multipliers are derived from persisted state, a completed elevator settlement lifts the buyer score, the score prices the next sale, a suspended buyer is structurally refused with a coded enabling tool, and a default persists through the tick and snapshot reload. The remediated gaps:

1. **REP-01 (Medium, fixed)** — agronomist/crop-consultant consultation fees and the contractor per-acre rate now apply the standing service-fee multiplier; neutral 50 is exactly 1.0, status readouts and charged fees derive from the same helper.
2. **REP-02 (Medium, fixed)** — a score-band-blacklisted buyer is visible in `get_market_standing` (band, cause, `nextEnablingTool`), emits a `contract:band_blacklist:<buyer>` alert, and is recoverable through the new `rebuild_buyer_trust` tool (fee + bounded score restore) while list-cause buyers keep `appeal_contract_default`.
3. **REP-03 (Medium, fixed)** — sale standing is earned per cumulative revenue milestone and capped per day, so splitting one lot into many partial `settle_elevator` tickets no longer farms standing.

Lower-severity findings are also implemented: regulator standing has a bounded clean-year positive writer and a correct `nextEnablingTool` (REP-04), standing writes append a bounded per-event history with unique ids (REP-05), a second season can start from persisted standing via `reputationSeed` and the published `farm-career-2y` scenario (REP-06), and `spotQuoteForLot` prices blended buyer standing (REP-07 — verified live in current source).

## Stage verdicts (current)

| Stage | File | Verdict |
|---|---|---|
| Score authority | [01-score-authority.md](01-score-authority.md) | **Fully functional** — score reads persisted state only; no caller can supply a score; one authoritative mutation path with a bounded per-event history |
| Elevator terms | [02-elevator-terms.md](02-elevator-terms.md) | **Functional** — `priceMultiplier` reaches `settledLotPriceCents`; `spotQuoteForLot` uses the same blended standing as `sell_spot`/`settle_elevator`; `termsMultiplier` remains display-only at the elevator |
| Service fees | [03-service-fees.md](03-service-fees.md) | **Functional** — vet, agronomist/crop consultant, nutritionist and contractor fees all fall with standing (REP-01 fixed) |
| Buyer block | [04-buyer-block.md](04-buyer-block.md) | **Functional block + recovery** — list-cause appeals and band-cause `rebuild_buyer_trust` are both live and alert-visible (REP-02 fixed) |
| Default memory | [05-default-memory.md](05-default-memory.md) | **Durable within a run and across seasons** — defaults persist; `reputationSeed` and `farm-career-2y` carry standing into season two (REP-06 fixed) |

### Pre-remediation audit snapshot (2026-12-28, source-verified only)

Preserved from the original audit pass before remediation:

> **Partially ready (source-verified, not runtime-probed).** Three Medium defects kept the strategy from being cleanly playable: REP-01 agronomist/contractor fees, REP-02 band blacklist remediation, REP-03 split-sale farming. Lower findings: REP-04 one-way regulator standing, REP-05 aggregate-only history, REP-06 no second-season carryover, REP-07 raw-vs-blended standing drift.

| Stage | Pre-remediation verdict |
|---|---|
| Score authority | Fully functional for score authority; aggregate-only history (REP-05), sale farming (REP-03), no carryover (REP-06) |
| Elevator terms | Functional for price; terms display-only; raw-vs-blended drift (REP-07) |
| Service fees | Partial — vet and nutritionist fees fall; agronomist and contractor fees do not (REP-01) |
| Buyer block | Functional block; partial recovery — list-cause appeal works, band-cause has no recovery path (REP-02) |
| Default memory | Durable within a run; buyer-default cascade unreachable |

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

