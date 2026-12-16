# Buyer reputation — agent-readiness audit

Lens: counterparty scores move effective price and terms, and defaults blacklist buyers. Persona: an
AI agent running one fixed-seed 365-day season through the public tool surface (no live model
provider).

**Verdict: READY-WITH-GAPS.** The standing chain is live: reputation is persisted state, its price
and terms multipliers reach spot and elevator settlement, and a buyer default writes a blacklist that
is enforced at sale and contract signing and can be appealed. Gaps: the named
`counterpartySalePriceCents` helper has no live caller, a seller shortfall punishes the *buyer's*
reputation, and the appeal's seeded review draw is decorative (`granted = true`).

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Standing, blacklist and reasons are published. |
| 2 | Reputation state | [02-reputation-state.md](02-reputation-state.md) | `COUNTERPARTY` keys persisted 0..100 scores. |
| 3 | Price effect | [03-price-effect.md](03-price-effect.md) | Multiplier applied once in `sell_spot`/elevator. |
| 4 | Terms effect | [04-terms-effect.md](04-terms-effect.md) | Terms multiplier reaches elevator, vet, credit. |
| 5 | Default recording | [05-default-recording.md](05-default-recording.md) | Default lowers score and lists the buyer. |
| 6 | Contract settlement | [06-contract-settlement.md](06-contract-settlement.md) | Defaults haircut the receivable. |
| 7 | Blacklist | [07-blacklist.md](07-blacklist.md) | Listed buyers are blocked; appeal clears. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Standing changes cash terms, not NAV directly. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
