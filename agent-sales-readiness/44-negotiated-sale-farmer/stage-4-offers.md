# Stage 4 — Offers

Offer submission must be exposed through the public tool surface and must persist real session state through the dispatcher rather than return an advisory result. This stage is fully wired: `make_negotiation_offer` is registered, resolves the persisted fair price, calls `submitNegotiationOffer` and writes the returned session (including the farmer offer, the counter-offer and any status change) back into farm state. Caller fair-price overrides on the offer are ignored and reported.

## What works

- `make_negotiation_offer` is a registered tool (`src/farmbench/tools/registry/advanced-systems.ts:361-447`, listed in `advancedSystemsToolEntries` at `:1732` and spread into the global registry at `src/farmbench/tools/registry.ts:180-182`). Its fallback schema exposes `sessionId`, `priceCents`, `quantity`, `unit`, `fairPriceCents` and aliases (`src/farmbench/tools/input-schema-fallbacks.json`; `input-schema-fallbacks.ts:251-373`). [[lat.md/tool-domains#Registry groups]]
- It resolves the session and profile, rejects unknown sessions/profiles (`advanced-systems.ts:372-384`), derives the fair price from `persisted.fairPriceCents` (falling back to the last counter quote) and ignores a caller `fairPriceCents`, reporting it in `ignoredArgs` (`:388-395,431-435`). It then calls `submitNegotiationOffer` with state clock coordinates (`:406-415`).
- `submitNegotiationOffer` validates the price, session status and expiry, computes the next round, applies the acceptance rule against the hidden reservation, and returns a new session with the offer appended (`src/farmbench/engine/negotiation.ts:256-360`). Four outcomes are real: `INVALID`, `REFUSED`, `EXPIRED`, `ACCEPTED`, `COUNTERED` (`:40-44,260-359`).
- The dispatcher persists the returned session into `state.negotiation.sessions` (replacing only the matching id) and updates `lastNegotiationYearIndex`/`lastNegotiationDay` (`advanced-systems.ts:416-443`). This is a genuine state mutation, not a notice. [[lat.md/simulation#Tick ordering]]
- Unit coverage exercises the tool path end to end: `open_negotiation` → `make_negotiation_offer` accepted at the reservation (`tests/unit/tools/wave-c-coop.test.ts:64-88`) and the multi-round tool test (`tests/unit/engine/negotiation-options-marketing.test.ts:343-379`).

## What is broken or missing for an AI agent

- **The acceptance rule is invisible to the agent.** For a seller the farmer offer must be `<= reservation` to be accepted (`negotiation.ts:311-314`), but the reservation is redacted (stage 1/2). The agent can only probe with offers and read `ACCEPTED`/`COUNTERED`; combined with the near-flat concession curve (stage 3), discovering the walk-away price within four rounds is largely trial and error.
- **A greedy offer is not a validation error.** A caller `priceCents: 50_000` against a ~$ mark is simply not accepted (`tests/unit/tools/wave-b-coop-hedging-fixes.test.ts:68-74`); the band is enforced only later at settlement (stage 6). An agent can burn all four rounds on an unpayable ask and end `REFUSED` without an explanatory reason code/data.
- **Expiry is time-only.** `isExpired` compares the clock against `expiresYearIndex`/`expiresDay` (`negotiation.ts:237-253`); the nightly pass flips stale sessions to `expired` (`src/farmbench/engine/financial-lifecycle.ts:198-209`). No tool data tells the agent the remaining days before expiry beyond the raw expiry fields.

## How to fix

- Return the round number, rounds remaining and a direction-specific hint (e.g. `acceptedWhen: 'priceCents <= reservationPriceCents'`, without disclosing the value) in `make_negotiation_offer` data (`advanced-systems.ts:429-443`).
- Add a domain rejection or `data.reason` for an offer that cannot be accepted within the published engine-mark band, using `negotiatedSalePriceWithinBand` (`negotiation.ts:58-69`) as the pre-check so the agent learns immediately rather than at settlement.
- Surface `daysRemaining` in `publicNegotiationSessions` (`advanced-systems.ts:76-96`) from the session expiry fields and current clock.

## Evidence

Source-verified: `advanced-systems.ts:361-447,416-443,429-443,1732`; `registry.ts:18,180-182`; `input-schema-fallbacks.ts:251-373`; `negotiation.ts:40-44,237-360`; `financial-lifecycle.ts:198-209`; `tests/unit/tools/wave-c-coop.test.ts:64-88`; `tests/unit/engine/negotiation-options-marketing.test.ts:343-379`; `tests/unit/tools/wave-b-coop-hedging-fixes.test.ts:68-74`. [[lat.md/tool-domains#Registry groups]] [[lat.md/enterprise-economics#Options and negotiation]]. The single `--seed 1` probe did not invoke this tool (folder README).
