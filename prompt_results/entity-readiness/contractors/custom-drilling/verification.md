# Verification — Custom drilling (re-run 2026-11-28)

Persona adopted (not probed): fixed seed `farmbench` (handler fallback), ruleset `standard`, shipped opening farm with a real non-energy field and positive cash, horizon 365 days / 1,460 ticks / four phases. No dispatcher probe or model provider was run; runtime success is never claimed.

## Evidence labels and probe status

- **source-verified** — read directly from current `src/farmbench/**` and `lat.md/` on 2026-11-28; all line numbers are from that read.
- **committed-artifact** — the 2026-11-27 files previously in this folder were used only as candidate claims; every claim was re-checked and stale content replaced.
- **runtime-probed** — none. No `bun test`, no full `lat check` chain, no fixed-seed public-dispatcher probe and no live model provider was run (no operator authorization).
- **historical** — the prior audit's findings that are now resolved: C-05 (Night cash gate) and a partial mitigation (no-till notice is shared across services) (specific Night no-till refusal).

## What was re-verified

1. Every named symbol in §4 of the prompt was located in current source with an exact line/symbol citation and live callers were searched exhaustively (`registry.ts`, `machinery.ts`, `contractor-capacity.ts`, `coop-system.ts`, `observe-views.ts`, `foundation.ts`, `commercial-helpers.ts`).
2. Claimed gaps were accepted only if they still hold in current source; resolved claims were removed from the open list and marked NOW-FIXED with the current fixing symbol.
3. Constants, rate algebra, capacity math, penalty/reputation factors and gated effects were re-derived from source rather than copied from the prompt.
4. New gaps found during re-derivation (notably H-01) were added with an exact fix.

## What was NOT established

- No dispatcher reachability, provider tool-list delivery, replay success or 365-day terminal state is claimed: those require an authorized fixed-seed run.
- Economic viability is **Not verifiable**: no season was run and neither the reference rate nor one seed establishes profitability.
- No ledger posting, residue change or standing delta was observed at runtime; all such statements are source-verified structural facts only.

## Source-only structural certainties

- Arithmetic identities (`0.8 + score/250`, `base x (1 + 1.5 x booked^2)` capped at 2.5x, `ceil(acres/10)` crew-days, nine-week horizon) are source-verified.
- A missing caller (e.g. `nextWeekWithCapacity` on the `drill` booking path, or an `available` predicate on `hire_contractor`) is a source-verified structural finding.
