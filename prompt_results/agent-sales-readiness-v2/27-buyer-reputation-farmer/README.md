# Buyer reputation - agent readiness audit (re-run)

**Lens:** counterparty scores move effective price and terms, and defaults blacklist buyers.
**Persona:** an AI agent playing a fixed-seed (`seed 1`) 365-day season through the public tool
surface, no live model provider. It checks buyer reputation before contracting, prices in the
terms, records defaults, and verifies that blacklisting removes a buyer from the sale surface.

**Verdict: READY-WITH-GAPS.** The narrow chain is real - reputation is persisted state, its price
multiplier moves actual sale cash, its terms multiplier reaches elevator settlement, forward
shortfall penalties, processor pickup timing, vet advice and loan pricing, and a blacklisted buyer
is structurally refused at the main sale outlets. But the default -> blacklist loop is
semantically wrong: the only writer of the `buyer_default:` marker is the *seller's* shortfall, so
the farm's own delivery failure is settled as a *buyer* default - the farm loses half its
receivable, the buyer is blacklisted, and a false `BUYER_DEFAULT` notice is filed. A buyer that
reaches the score-band blacklist has no recovery path at all, and the reputation writes in that
path bypass the canonical standing key, so one real buyer is split into two records.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Scores/bands are in `Observation.reputation`; the richer `sales.buyerStanding` slice is budget-pruned away (probe: `sales` absent). |
| 2 | Reputation state | [02-reputation-state.md](02-reputation-state.md) | `COUNTERPARTY` keys are real persisted 0..100 state, seeded, invariant-checked and observable. |
| 3 | Price effect | [03-price-effect.md](03-price-effect.md) | `reputationPriceMultiplier` reaches `sell_spot`, elevator, forward and co-op cash (probe: 446/460/474/483 cents at score 20/50/80/100). |
| 4 | Terms effect | [04-terms-effect.md](04-terms-effect.md) | Terms multiplier prices forward shortfall, elevator settlement, processor lag, vet confidence and loan spread. |
| 5 | Default recording | [05-default-recording.md](05-default-recording.md) | `recordDefaultReputation` persists score/defaults, but writes under `spot_elevator` while readers use `elevator`. |
| 6 | Contract settlement | [06-contract-settlement.md](06-contract-settlement.md) | `settleDueForwardContracts` is live; a seller shortfall triggers the buyer-default haircut (probe: 23,000 of 46,000 cents written off). |
| 7 | Blacklist | [07-blacklist.md](07-blacklist.md) | `buyerStandingBlock` refuses main outlets, but band blacklists are unappealable and the destination ranking still advertises them. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | What the fixed-seed probes prove, and what remains cosmetic or dead. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked list.

## Evidence labels

- **source-verified** - read in this checkout, with file/symbol and the caller chain.
- **runtime-probed** - executed here on `seed 1` through the in-process dispatcher (short
  horizon, not a full 365-day year; see the limitation below).
- **doc-claim** - what the named `lat.md` document says, which may disagree with the code.

## Method and limitation

The prompt names six sections of work. This run read the required `lat.md` docs plus `README.md`,
traced every named helper to its live callers, and ran fixed-seed probes (`seed 1`): a
reputation-to-price sale ladder, a band-blacklist appeal check, a destination-ranking read, a
deferred-pay contract with a seller shortfall, and observation-sizing reads. A full 365-day
dispatcher year is not a lightweight probe
(the project's own docs note a full-year replay on the 1 m grid is impractically slow and the tick
budget is a provisional 50 ms), so no full-year run was executed under the operator's compute
constraint. Long-horizon conclusions are traced from the tick wiring (`CANONICAL_SYSTEM_ORDER` ->
market Night pass -> `settleDueForwardContracts`) and the short probes rather than from a year run.

## Scope

In scope: counterparty reputation, buyer standing, sale pricing by standing, forward-contract
default settlement, blacklist enforcement, and the observation/tool surface around them.
Out of scope: the farmer's home life, succession, honey grade, certification premiums and general
crop grading except where a counterparty sale directly changes them.
