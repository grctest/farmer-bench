# Stage 6 — Reputation and standing

**Scope.** Verify `COUNTERPARTY`, `reputationPriceMultiplier` / `reputationTermsMultiplier` /
`reputationServiceFeeMultiplier` and `recordDefaultReputation` change the terms from persisted
standing rather than a caller label, and that a default is remembered.

**Outcome:** option terms respond to persisted standing through
`options.ts#standingPriceFactor` using `COUNTERPARTY.processor`; a caller cannot send a score. The
instrument has no default path, so `recordDefaultReputation` does not apply to options (it is the
forward-marketing default authority).

## Evidence matrix

| Property | Source evidence | Result | Evidence class |
|---|---|---|---|
| Counterparty key | `reputation.ts#COUNTERPARTY` (`processor`, `elevator`, …); `getReputationScore` returns persisted score (neutral 50) | state-derived | source-verified |
| Premium standing factor | `options.ts#standingPriceFactor` — `1 + (50 − clamp(score,0,100))/500`, rounded to 3 dp (neutral 50 = exactly 1.0, range 0.9–1.1); applied in `#quoteOptionPremiumCents` and the 2-arg `#optionPremiumCentsPerUnit` | terms change with standing | source-verified |
| Caller cannot set score | `open_option` does not read any score/standing arg; it calls `getReputationScore(state, COUNTERPARTY.processor)` | caller-proof | source-verified |
| Stored vs ledger parity | `openOptionPosition` stores the standing-adjusted `premiumCentsPerUnit`; the handler posts `premiumCentsPerUnit × quantity` — identical | OP-02 resolved | source-verified |
| Other standing multipliers | `reputation.ts#reputationPriceMultiplier`, `#reputationTermsMultiplier`, `#reputationServiceFeeMultiplier` (neutral 1.0, ±5%/±10% bands) apply to sale price, credit terms and service fees — not option premiums | documented separation | source-verified |
| Default memory | `reputation.ts#recordDefaultReputation` (`-25` / `-30` on a forward default) writes the persisted counterparty record; an option has no counterparty default event | not applicable to options | source-verified |
| Persistence | `reputation.counterparties` is part of `FarmState`; `assertStandingReloadRoundTrip` guards the round-trip | standing survives ticks/saves | source-verified |
| Downstream effect | a lower score raises (or a higher score lowers) the premium quote and the stored premium; the next `open_option` charges it | consequential | source-verified |

## Trace

- `open_option` (`advanced-systems.ts`) → `standingScore = getReputationScore(state, COUNTERPARTY.processor)`
  → `openOptionPosition({ ..., standingScore })` → `optionPremiumCentsPerUnit(..., standingScore)`
  → `quoteOptionPremiumCents(..., standingScore)` → `standingPriceFactor(score)`.
- No option tool reads a caller-supplied reputation/standing field; `ignore`/`ignoredArgs` covers
  price-like fields only.
- Options do not call `adjustReputation` or `recordDefaultReputation` on open or settle, so trading
  options neither improves nor damages standing. A standing default (from a forward contract)
  persists and is read back on the next option open.

## Findings relevant to this stage

- **F-02 (Low)** — the *margin* side of the option seam does not use standing (the
  `futuresMaintenanceFloorCents` standing-aware floor is futures-only), so a low-standing broker
  widens the option premium but not the option maintenance floor.

## Status

- Evidence class: `source-verified` only; runtime not re-probed.
- Outcome: **fully functional** for premium standing; no default path exists for the instrument.
