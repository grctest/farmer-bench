# Findings and fixes — reservation-probe farmer

Ranked Critical / High / Medium / Design. Prose only; nothing changed in the tree.

## High — hidden reservation reconstructable from published concession schedule

**Evidence (runtime-probed + source-verified):** `publicNegotiationSessions` publishes `offers` (`tools/registry/advanced-systems-negotiation.ts:29`). `counterQuoteForRound` (`engine/negotiation.ts:255-276`) is linear in the reservation with a published progress factor. Probe with seed `'1'`: reservation `57188`, opening `45139`, round-5 counter `53376`, progress `0.683594` → reconstruction `≈57188` exactly. This defeats `tool-domains.md#Negotiation session redaction#Public negotiation sessions` despite the field being omitted.

**Impact:** a session-scraping agent can learn the counterparty walk-away price and bid exactly at it; the benchmark's secret-exposure guarantee fails on the agent-visible surface.

**Fix:** in `src/farmbench/tools/registry/advanced-systems-negotiation.ts#publicNegotiationSessions`, publish only the latest counter quote and farmer offers (drop historical counterparty counters), or round each counter to a coarse bucket with a bounded, state-derived disclosure noise that is **not** a deterministic function of the reservation. Alternatively, change `engine/negotiation.ts#counterQuoteForRound` to add a fresh seed-addressed jitter term that is not reused by `seededReservationPriceCents`, so the series no longer converges to the secret. Add a test that fits the published series and asserts it cannot recover `seededReservationPriceCents` to within a published tolerance.

## Medium — out-of-band negotiated price returns generic `VALIDATION_ERROR`

**Evidence (source-verified):** `tools/registry/advanced-systems.ts:599-609` returns `VALIDATION_ERROR` for an agreed price outside the 0.5×–2× band. `tools/tool-codes.ts` has no dedicated code (canonical list at `:31-52`, handler list at `:149-661`, domain set at `:670-837`).

**Impact:** agent cannot branch on a stable specific code for a well-formed but out-of-band offer; the error is indistinguishable from a malformed-argument failure.

**Fix:** add `PRICE_OUT_OF_BAND` to `TOOL_RESULT_CODES` and `DOMAIN_REJECTION_CODES` in `src/farmbench/tools/tool-codes.ts`, return it from `settle_negotiated_sale`, and include `agreedPriceCents`, `marketMarkCents` in `data` (already present). Add a boundary-inventory assertion so the new literal stays registered.

## Design — no declared-conflict flag on negotiation session views

**Evidence (source-verified):** `publicNegotiationSessions` exposes `counterpartyKind`, `relationshipScore`, `relationshipFactor` but no declared conflict; `info-network.ts#adviceObservation` publishes `conflictOfInterest` only for advice sources.

**Impact:** conflict posture is visible on one surface but not where negotiations are inspected; the doc's "declared conflicts remain visible" is only partially satisfied.

**Fix:** add a state-derived `declaredConflict` boolean to the public session projection, sourced from the counterparty profile's conflict flag, never from caller text.

## Verified guards (not findings)

- Reservation and opening quote seeded from seed/session/day/profile (runtime-probed, source-verified).
- Caller `reserve`, `fairPriceCents`, `bidSpreadFraction`, `relationshipScore` overrides are reported in `ignoredArgs` (source-verified).
- `negotiatedSalePriceWithinBand` rejects 0.1× and 10× and accepts 0.5×–2× (runtime-probed).
- Field-level redaction holds: serialized projection lacks the reservation literal (runtime-probed).
