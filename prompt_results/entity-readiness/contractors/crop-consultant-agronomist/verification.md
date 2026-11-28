# Verification — Crop consultant / agronomist (re-run 2026-11-28)

Persona adopted (not probed): fixed seed `farmbench` (handler fallback), ruleset `standard`, shipped opening farm with the relevant herd/cash seam, horizon 365 days / 1,460 ticks / four phases. No dispatcher probe or model provider was run; runtime success is never claimed.

## Evidence labels and probe status

- **source-verified** — read directly from current `src/farmbench/**` and `lat.md/` on 2026-11-28; line numbers are from that read.
- **committed-artifact** — the 2026-11-27 files previously here were used only as candidate claims; each was re-checked and stale content replaced.
- **runtime-probed** — none. No `bun test`, no full `lat check` chain, no fixed-seed public-dispatcher probe and no live model provider was run (no operator authorization).
- **historical** — prior claims now resolved: none reported at High severity in the prior audit.

## What was re-verified

1. All named §4 symbols located with exact citations and callers searched (`consultation.ts`, `registry/consultation.ts`, `registry.ts`, `call-vet.ts`, `care.ts`, `lender.ts`, `finance-credit.ts`, `observe.ts`, `tick.ts`, `ledger.ts`, `scoring.ts`, `invariants.ts`).
2. Each stale finding accepted only if it still holds in current source; resolved findings removed from the open list and marked NOW-FIXED.
3. Fee/lag/accuracy/bias/conflict profiles, brief/budget gates, settlement delta and freshness were re-derived from source.

## What was NOT established

- No dispatcher reachability, tool-list delivery, replay success or 365-day terminal state is claimed.
- Economic viability is **Not verifiable**; no season was run and neither the fee nor one seed establishes profitability.
- No reply, fee posting, herd/field change or standing delta was observed at runtime; all statements are source-verified structural facts only.

## Source-only structural certainties

- `0.8 + score/250` (contractor), `clamp(0.6 + len/200, 0.5, 1)` brief quality, `confidence < 0.6 -> seek_second_opinion`, and `+/-1` settlement deltas are source-verified arithmetic.
- A helper with no live caller (e.g. `request_consultation` as a provider-visible name, or the new `engine/livestock/call-vet.ts` export) is a source-verified structural finding.
