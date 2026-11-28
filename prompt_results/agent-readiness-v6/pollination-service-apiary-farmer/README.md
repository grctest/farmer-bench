# Pollination-service apiary farmer — agent-readiness v6 audit (re-run)

## Verdict

**Partially functional.** Offers, colony reservation and calibrated fees are live and state-bound, but settlement books the farm's own rented-out colonies as an expense (no revenue), `cancel_contract` is unreachable through the public router, and the contract sub-API is undiscoverable in the tool description. **Technical support:** partial (1 High, 1 Medium, 1 Low). **Economic viability:** **Not verifiable** — no authorized fixed-seed run; the advertised per-hive revenue is not posted by source.

## Audit basis (recorded persona parameters)

- Source-only re-derivation on 2026-11-28, HEAD `b22a8a34`.
- Seed `3`; ruleset `standard`; opening `default crop farm`; horizon `365 days (yearIndex 0)`.
- No `bun test`, full check chain, live model, or dispatcher probe. Runtime behavior **not re-probed**.

## Evidence classes

**source-verified** = direct current-source reads (all findings). **committed-artifact** = `lat.md`/CHANGELOG, dated. **runtime-probed** = none. **historical** = earlier audit folders (leads only).

## Stage summary

| Stage | Technical status | Key evidence class | Finding |
|---|---|---|---|
| 1. Contract exposure | Schema admits offers/fields/positive hives; router incomplete | source-verified | F100-02, F100-03 |
| 2. Colony reservation | Own colonies reserved onto field, freed on cancel (cancel unreachable) | source-verified | F100-02 |
| 3. Fee authority | Live calibrated fee, caller cannot override | source-verified | none |
| 4. Yield contribution | Bloom factor + booking-fee share live; revenue direction wrong | source-verified | F100-01 |
| 5. Recurrence/invariants | One contract/year, invariants live | source-verified | none |

## Now-fixed / resolved since prior audit

- **No-delivery booking-fee settlement** (`settlementKind:'booking'`, `settlementNote`) is wired in `src/farmbench/engine/bees.ts:1555-1580` (wave-1 fix, source-verified).
- **Accept-contract observability:** `data` now includes `settlementDueDay` (`registry-apiary-contracts.ts:468-472`, commit `d65e9624`) — a recent addition; does not resolve F100-02/F100-03.

Full traces: `stage-1-contract-exposure.md` … `stage-5-recurrence-and-invariants.md`, `findings-and-fixes.md`, `verification.md`.
