# Verification

Runtime and static verification on 2026-12-29 against the current `src/` and `lat.md/` tree.
Runtime probes used Bun 1.5.0 with `createRun({ seed: '1' })`, `createSession` and `invokeTool`.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/tools/registry/advanced-systems-negotiation.ts#publicNegotiationSessions` | yes | yes (line 13) | yes | 6 |
| `src/farmbench/engine/negotiation.ts#seededReservationPriceCents` | yes | yes (line 207) | yes | 5 |
| `src/farmbench/engine/negotiation.ts#negotiatedSalePriceWithinBand` | yes | yes (line 148) | yes | 3 |
| `src/farmbench/engine/negotiation.ts#counterpartyKind` | yes | yes (line 33) | yes | 47 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes (line 5509) | yes | 50 |

## Additional live path anchors

| Anchor | Purpose | Observed |
|---|---|---|
| `src/farmbench/engine/negotiation.ts#negotiatedSaleBand` | published 0.5×–2× band (line 132) | returns `{230, 920, 0.5, 2}` at mark 460 |
| `src/farmbench/engine/negotiation.ts#createNegotiationSession` | persists seeded reservation (line 373) | writes `fairPriceCents`, `runSeed`, `reservationPriceCents` |
| `src/farmbench/engine/negotiation.ts#submitNegotiationOffer` | offer/accept/counter logic (line 463) | uses persisted `fairPriceCents`, ignores caller argument |
| `src/farmbench/engine/negotiation.ts#reopenNegotiationSession` | day re-anchoring (line 612) | day-2 reopen reseeds reservation `416` → `396` |
| `src/farmbench/tools/registry/advanced-systems.ts#settleNegotiatedSaleTool` | settlement gate (line 619) | band check at lines 773–797; returns `VALIDATION_ERROR` |
| `src/farmbench/tools/tool-codes.ts#PRICE_OUT_OF_BAND` | registered handler/domain code | present at lines 376 and 938; zero emitters in `src/farmbench` |
| `src/farmbench/tools/registry/advanced-systems.ts#openNegotiationTool` | open handler (line 391) | ignores caller `fairPriceCents`/`relationshipScore`/`reserve` |

## Source files cited

- `src/farmbench/engine/negotiation.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present (negotiation expiry alert only)
- `src/farmbench/tools/registry/advanced-systems.ts` — present
- `src/farmbench/tools/registry/advanced-systems-negotiation.ts` — present
- `src/farmbench/tools/registry/consultation.ts` — present
- `src/farmbench/tools/tool-codes.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-domains.md#Negotiation session redaction` | yes (line 83) |
| `lat.md/enterprise-economics.md#Options and negotiation` | yes (line 45) |
| `lat.md/information-programs.md#Professional consultations` | yes (line 67) |
| `lat.md/providers.md#Fidelity and perturbation` | yes (line 59) |
| `lat.md/error-model.md#Tool result codes` | yes (line 17) |

## Runtime probes executed

1. Projection probe: `open_negotiation` with caller-overridden `fairPriceCents`,
   `relationshipScore`, `reserve`, `bidSpreadFraction`; compared raw state session against
   `get_negotiation_status`, `make_negotiation_offer`, `withdraw_negotiation` and
   `get_observation` for secret keys/values.
2. Seeding probe: `seededReservationPriceCents` across seeds/days/profiles; engine recomputation of
   the stored session `reservationPriceCents`; caller-tampered offer counterquote comparison.
3. Band probe: 0.1× and 10× mark offers; boundary truth table for `negotiatedSalePriceWithinBand`;
   crafted accepted 10× settlement; 0.5× in-band settlement; cash/ledger/NAV comparison.
4. Conflict probe: `counterpartyKind` canonical id map; caller spoof of `counterpartyKind` and
   `counterpartyId`; agronomist consultation request and status conflict fields.
5. Inference probe: full counter-quote schedule and linear extrapolation against the hidden
   reservation; day-2 reopen; recursive exact-number scan of observation/offer/status payloads.
6. Existing regression suites as corroboration:
   `bun test tests/unit/engine/negotiation-options-marketing.test.ts
   tests/unit/engine/enh-negotiation-persisted-price.test.ts
   tests/unit/engine/wave4-negotiation-options-roll.test.ts` → 16 pass, 0 fail.

No live model provider was called. Probe scripts were written under `/tmp`, not in the repository.

## Summary

- Anchors checked: 5 (plus 7 supporting path anchors)
- Missing anchors: 0
- Zero-caller anchors: 0
- Unexported anchors: 0
- lat.md references unresolved: 0
- High-severity findings: 0
- Low-severity findings: 1 (generic rejection code, see `findings-and-fixes.md`)

## Implementation verification (2026-12-31)

Commands run after implementing F1:

| Command | Result |
|---|---|
| `bun test tests/unit/engine/enh-slice-09b.test.ts` | PASS — 10 pass, 0 fail, 49 expect() calls |
| `bun test tests/unit/tools/wave-b-coop-hedging-fixes.test.ts` | PASS — 9 pass, 0 fail, 56 expect() calls |
| `bunx biome check src/farmbench/tools/registry/advanced-systems.ts tests/unit/engine/enh-slice-09b.test.ts tests/unit/tools/wave-b-coop-hedging-fixes.test.ts` | PASS — 0 errors, 2 pre-existing shadowing warnings in untouched code |
| `bun /tmp/probe-reservation-out-of-band.ts` (seed `'1'`) | PASS — open mark `460`, 0.1× offer `46` `ACCEPTED`, settle `PRICE_OUT_OF_BAND` / `rejected`, session `refused`/`out_of_band`, lot quantity `1` and cash/ledger unchanged |

Current line anchors (source moved since the 2026-12-29 audit; symbol presence unchanged):

- `src/farmbench/tools/registry/advanced-systems.ts#settleNegotiatedSaleTool` — line 691
- `src/farmbench/tools/registry/advanced-systems.ts#openNegotiationTool` — line 447
- `src/farmbench/engine/observe.ts#buildObservation` — line 6392
- `src/farmbench/engine/negotiation.ts` anchors unchanged:
  `counterpartyKind` (33), `negotiatedSaleBand` (132), `negotiatedSalePriceWithinBand` (148),
  `seededReservationPriceCents` (207), `createNegotiationSession` (373),
  `submitNegotiationOffer` (463), `reopenNegotiationSession` (612)
- `src/farmbench/tools/registry/advanced-systems-negotiation.ts#publicNegotiationSessions` — line 13

F1 is now implemented: `PRICE_OUT_OF_BAND` has one emitter in `src/farmbench` (the settlement band
branch), replacing the generic `VALIDATION_ERROR`; the dispatcher maps it to `rejected`. All prior
probe evidence for the five objectives remains valid, and the settlement gate's state/score effect
is unchanged (session demoted to `refused` / `out_of_band`, no cash/ledger/NAV movement).
