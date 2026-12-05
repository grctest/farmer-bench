# Audit — seed-production farmer (prompt 99)

Overall verdict: **Partially functional** (as identity-preserved grain); **Not functional** as the prompt's narrow strategy (certified seed SKU as the product)
Technical support: IP-grain path is live end-to-end in source; seed-lot-as-product has no sale path (`seed-*` lots are `NOT_SELLABLE`), and `relicense_seed` is unreachable (no receipt writer).
Economic viability: **Not established** — no seed-lot revenue path exists to price; IP premium (50c/bu) is a grain premium, not seed revenue. No runtime probe was run.

| Field | Value |
|---|---|
| Seed recorded | `1` (prompt example; **not run**) |
| Ruleset | single mode (`realism_v1` baseline) |
| Opening scenario | canonical opening farm (`createRun`/`buildStartingState`) |
| Horizon | 365 days |
| Evidence class | **source-verified** (+ **historical** prompt notes); runtime **not re-probed** |

Prompt notes re-verified: SP-01 still reproduces (caller flags + no per-lot fine idempotency); SP-03 still reproduces (`seedSkuGateMet` fails open); all prompt-cited symbols resolve in current source (owners: `specialty-contracts.ts` for `isApprovedSeedSku`/`seedSkuGateMet`/`IP_ISOLATION_REQUIRED_M`/`REFUGE_REQUIRED_PCT`/`SAVED_TRAIT_SEED_FINE_CENTS`/`plantingBlocked`/`postStewardshipFine`; `tools/registry/inputs.ts#relicense_seed`). SP-02 is named in the prompt's notes but not described in its body; no finding is assigned to SP-02 (see SP-07 for the closest locus, labelled presumed).

## Files

- `stage-1-identity-isolation.md` … `stage-5-profit-recurrence.md`
- `findings-and-fixes.md` — SP-01, SP-03…SP-08 with exact fixes and proposed +/- regressions
- `verification.md`

## Top findings

1. **SP-05 High** — seed lots are explicitly unsellable; there is no certified-seed sale outlet, price, or settlement — the persona's product cannot become cash.
2. **SP-04 Critical (stage 4)** — `relicense_seed` requires a `seed_receipt:<lotId>` application that no `src/` code ever writes; the recovery path is unreachable.
3. **SP-01 High** — saved-seed enforcement trusts caller flags at activation and the stewardship fine has no per-lot once-key (repeat attempts re-fine; dispatcher commits the fined state).
