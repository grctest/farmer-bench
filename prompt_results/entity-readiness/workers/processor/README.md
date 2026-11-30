# Processor counterparty — individual-entity audit index (renewed 2026-11-30)

**Overall verdict: Partially functional.** Core gap now: Low — Low — (Low) — Processor is a global key, not a per-processor catalog id.

## Recorded context

- Seed: `b041-reaudit` (fixed; no public-dispatcher probe authorized).
- Ruleset: shipped catalog (`reputation.ts`, `markets.ts`, `buyer-standing.ts`, animal welfare).
- Opening scenario: day 1 morning from `buildStartingState(catalog)`; agent sends conforming livestock to `send_to_processing`, watches standing and the next sale's payout.
- Horizon: 365-day crop year / 1460 phase ticks; second-year paths source-only.
- Evidence: **source-verified** direct reads of current `src/`; runtime **not re-probed**; prior reports **historical**/**committed-artifact** leads only.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity and catalog | `stage-01-identity-and-catalog.md` | Mostly functional |
| 2 Discovery and interaction | `stage-02-discovery-and-interaction.md` | Fully functional |
| 3 Standing and effect | `stage-03-standing-and-effect.md` | Mostly functional |
| 4 Spatial and setback interaction | `stage-04-spatial-and-setback-interaction.md` | Mostly functional |
| 5 Reputation consequences | `stage-05-reputation-consequences.md` | Mostly functional |
| 6 Observation and alerts | `stage-06-observation-and-alerts.md` | Partially functional |
| 7 Failure modes and recovery | `stage-07-failure-modes-and-recovery.md` | Mostly functional |
| 8 Profit, invariants and repeatability | `stage-08-profit-invariants-and-repeatability.md` | Not verifiable (source-only) |

## Open findings

| ID | Severity | Summary |
|---|---|---|
| P-03 | Medium | `send_to_processing` applies only the price multiplier; no processor term consumer |
| P-01 | Low | Processor is a single global `COUNTERPARTY.processor` key, not a per-processor catalog id |
| P-05 | Low | Observation shows base price multiplier but not the applied compliance/welfare/transport overlay |

## Now-fixed items

- **P-02 (was High, "completed processor sales never record processor standing") — RESOLVED [source-verified].** The success branch now calls `recordWelfareReputation` (`tools/registry/markets.ts:1426-1434`), which delegates to `recordProcessorStanding` (`reputation.ts:366-378`, `:301-307`). Every completed sale writes processor standing; the literal no-writer gap no longer reproduces. Caveat: the delta is welfare-derived, not payout-derived via `recordBuyerSale`.
- **P-04 (was High, "`recordWelfareReputation` has no live caller") — RESOLVED [source-verified].** Live caller at `markets.ts:1426`; internal wiring to the processor key at `reputation.ts:371-378` is also intact.

Resolved items already present in the prior report remain source-verified: `recordProcessorStanding` live via ecosystem clawback (`tools/registry/programs.ts:990`), `reputationTermsMultiplier` has live callers generically (`buyer-standing.ts:115`, `elevator.ts:1193`, `consultation.ts:524`), and the dated `kind:'processing'` receivable is booked at `markets.ts:1396-1407`.

See `findings-and-fixes.md` and `verification.md`.

## Renewal status (2026-11-30)

Overall verdict: **Partially functional**. Core gap: Low — Low — (Low) — Processor is a global key, not a per-processor catalog id.

This renewal block supersedes the historical finding lists above; the stage index and persona sections are preserved.

Open findings now:

- `P-01` — Low — Low — (Low) — Processor is a global key, not a per-processor catalog id
- `P-03` — Medium — Medium — (Medium) — Processor outlet ignores the term multiplier
- `P-05` — Low — Low — (Low) — Observation does not disclose the exact applied processor multiplier

Resolved since the prior audit:

- P-02/P-04 (already resolved) — **Re-verified fixed:** `recordProcessorStanding` is the single-writer clawback authority (`reputation.ts`); `reputationTermsMultiplier` has live callers at `buyer-standing.ts:115`, `consultation.ts:533`, `credit.ts:728`, `elevator.ts:1255`; `send_to_processing` books a dated receivable; `VALUE_ADDED_PENDING_EXPIRY_DAYS` (`observe-alerts.ts`) exposes pending spoilage

Evidence: source-verified direct reads only; no live provider, `bun test`, full suite, or fixed-seed dispatcher run was performed.
