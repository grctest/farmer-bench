# Findings and fixes — the negotiated sale farmer (re-run)

Severity is relative to the negotiated-sale lens. Evidence labels: **source-verified**, **runtime-probed** (seed-1 `farmbench play`), **committed-artifact** (`scripted-year-baseline.json` / `scripted.ts`). The prior EIO block and the "advisory band/reservation" suspicion are resolved.

## Ranked findings (2 open)

| ID | Severity | Finding | Evidence |
|---|---|---|---|
| F-01 | MEDIUM | No seed-1 artifact for multi-round negotiation settlement or band rejection | committed-artifact: 12 scenarios, none negotiation; `scripted.ts` |
| F-02 | LOW | `settle_negotiated_sale` has no per-tool provider schema entry | source-verified: `advanced-systems.ts:538-540`, `input-schema-fallbacks.json` |

## Detailed fixes

### F-01 (MEDIUM) — No reference-year negotiation evidence
Add a `negotiated_sale` scenario to `SALES_MECHANIC_SPECS` in `scripted.ts`: open a session, submit several offers, assert geometric counter-quote convergence, settle in band, assert the cash/`ignoredPriceCents` delta, and attempt a caller price outside the band asserting `VALIDATION_ERROR`. Register it in the baseline generator and `scripted-year-baseline.json`.

### F-02 (LOW) — Thin provider schema for settlement tool
Add a per-tool fallback entry in `src/farmbench/tools/input-schema-fallbacks.json` for `settle_negotiated_sale` with `sessionId`, `lotId`, `quantity`, `priceCents`; `schemaWithExtraArgs` currently falls back to `COMMON_TOOL_ARG_KEYS`.

## Resolved since the prior sweep

- **Prior F-03 (INFO, "caller-price/band probe blocked by EIO") — RESOLVED, runtime-probed.** Seed-1 play works: `get_negotiation_status` returned `OK` with `sessions:[]` and fee bands; `open_negotiation` returned `UNKNOWN_PROFILE` for a bogus profile. Full multi-round settlement is a scenario gap (F-01), not a runtime block.
- **Prior F-04 (INFO, "redaction verified statically only") — RESOLVED, runtime-probed + source-verified.** Seed-1 status read exposed no reservation field; `publicNegotiationSessions` (`advanced-systems-negotiation.ts:8-42`) was recently strengthened to expose only the latest counterparty round plus agreed price, never `seededReservationPriceCents`.
- **"Band/reservation advisory-only" suspicion — RESOLVED, source-verified:** live callers at `negotiation.ts:267,305,402,445` and `advanced-systems.ts:560,599`; settlement uses `agreedPriceCents` (`advanced-systems.ts:625-635`) and reports caller price as `ignoredPriceCents` (`:662-664`).

Back to [README](README.md)
