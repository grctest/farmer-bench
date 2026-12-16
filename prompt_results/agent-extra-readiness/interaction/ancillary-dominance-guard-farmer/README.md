# Ancillary dominance guard - agent-readiness audit

Lens: ancillary income cannot dominate a season, yet capped calls still post
real cash.
Persona: an AI agent on a fixed-seed (`--seed 1`) season repeatedly invokes
posted ancillary offers to farm the cap, watching whether the dominance guard
holds the ceiling, whether each capped-but-accepted call still settles cash, and
whether a cap could ever count as a rejection and trip the three-strike lock.

**Verdict: READY-WITH-GAPS.** The guard, per-phase cap, season cap and capped
settlement are all live in one handler. The gaps are a silent no-op at zero
headroom, an unreachable night cap, and no invariant bounding the persisted
season counter.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Cap and dominance state appear only in tool data. |
| 2 | Offer enumeration | [02-offer-enumeration.md](02-offer-enumeration.md) | Offers come from the applications seam. |
| 3 | Dominance guard | [03-dominance-guard.md](03-dominance-guard.md) | Live at finance.ts:2989. |
| 4 | Cap computation | [04-cap-computation.md](04-cap-computation.md) | Phase table applied to every call. |
| 5 | Capped settlement | [05-capped-settlement.md](05-capped-settlement.md) | Partial cap posts; full cap posts nothing. |
| 6 | Rejection vs cap | [06-rejection-vs-cap.md](06-rejection-vs-cap.md) | Cap returns `OK`, rejection returns a code. |
| 7 | Three-strike lockout | [07-three-strike-lockout.md](07-three-strike-lockout.md) | Only failing codes accrue strikes. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | No committed cap-farming artifact. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = none (no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
