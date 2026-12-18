# Welfare-premium farmer — agent-readiness audit (v6 re-run)

## Verdict

**Overall: Partially functional.**

- **Technical support:** Partially functional. Every stage in the end-to-end loop has a live registry entry, a real handler, an engine mutation and a persisted-state path. The welfare index, premium multiplier, transport model, authoritative sale gate, processor floor and receivable settlement are all wired to persisted state and are not caller-forgeable. One High defect (a second, unguarded writer to the care ledger via standing duties), one Medium defect (an evasion fine dropped at the product-sale outlet), one Medium discoverability gap (two live sale verbs absent from the advertised action list) and one Low defect (mammal bedding staleness not scored in the dedicated bedding component) remain.
- **Economic viability: Not verifiable.** No dispatcher probe was run (operator forbids tests and live model calls). Source arithmetic bounds the premium at +8% (`WELFARE_MAX_PREMIUM`) and confirms all care/housing/transport/disposal costs are real posted ledger entries, but source alone cannot prove a fixed-seed 365-day season turns a profit for this persona. No seed-1 or reference-year profitability is claimed.

## Evidence basis (source-verified)

| Item | Value |
|---|---|
| Seed | 1 (example persona seed; **no runtime probe performed**) |
| Ruleset | `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig` line 233) |
| Livestock detail | `individual` (same function, line 235) |
| Opening scenario | `src/farmbench/engine/scenario.ts#buildStartingState`: H-001, 60 layers, cash 10,000,000c, 2,000 kg `layer-ration` lot L-002, 1,000 kg `straw-bedding` lot L-003, water_system + barn structures, one 40-acre field |
| Active domains | `livestock` active at opening (one herd); `markets`, `housing`, `labor`, `finance` available |
| Horizon | 365 days, 4 phases/day (1,460 ticks), year boundary at day 365 |
| Evidence classes used | **source-verified** (current source/docs), **committed-artifact** (dated CHANGELOG/lat.md), **historical** (prior-audit IDs in prompt). **runtime-probed: none.** |

## Report structure

| Document | Contents |
|---|---|
| [01-orientation.md](01-orientation.md) | Stage 1 — `get_welfare_report`, `get_herd_status`, `manage_livestock action=inspect` |
| [02-care-ledgers.md](02-care-ledgers.md) | Stage 2 — `husbandry_task`, `manage_workforce` roster/run_round/gaps, intervals, neglect, vaccine cold chain |
| [03-housing-stocking.md](03-housing-stocking.md) | Stage 3 — `get_herd_guide`, housing, pasture, rotation, stocking density |
| [04-husbandry.md](04-husbandry.md) | Stage 4 — breed, assist_birth, parturition, routine procedures, shearing |
| [05-transport.md](05-transport.md) | Stage 5 — live sale, auction, cull, processor delivery transport parity |
| [06-premium-settlement.md](06-premium-settlement.md) | Stage 6 — every sale outlet, welfare multiplier vs processor floor, cash vs receivable, gate parity |
| [07-profit.md](07-profit.md) | Stage 7 — cost/premium reconciliation, repeatability, year boundary, NAV |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, exact file/symbol fixes, positive/negative regressions, "Resolved since prior audit" |
| [verification.md](verification.md) | Claim labels, symbol coverage, what was and was not verified |

## Reading rules

- A helper/constant/notice with no live caller is not an implemented loop. Where that occurs (for example `MANAGE_LIVESTOCK_ACTIONS`) it is recorded as such.
- A source-only audit can establish a defect or an impossibility; it cannot establish runtime success. All dispatcher-dependent claims are therefore marked **source-verified (static)** and not **runtime-probed**.
- Committed artifacts (CHANGELOG entries, `lat.md` docs, golden/reference baselines) are dated evidence, not proof today's source behaves identically.
