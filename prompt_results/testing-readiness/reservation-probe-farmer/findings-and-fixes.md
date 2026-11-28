# Findings and fixes — reservation-probe farmer (re-audit 2026-11-28)

Severity-ranked Critical / High / Medium / Design. All fixes are prose proposals; nothing in the tree was changed. Every finding was re-verified against the current source this pass. **One prior High finding is now FIXED.**

## FIXED — hidden reservation reconstructable from published concession schedule

**Prior evidence:** `publicNegotiationSessions` published all `offers`, and `engine/negotiation.ts#counterQuoteForRound` is linear in the reservation with a catalog-derived progress factor, allowing exact line-fit reconstruction (prior probe ≈ `57188`).

**Resolution (committed-artifact, runtime-probed):** commit `d65e9624` (2026-11-28) filters the projection to farmer offers plus only the latest counterparty counter; a fresh probe confirmed published offers `[farmer:2, counterparty:5]` with the opening quote absent. The historical concession series — and therefore the reconstruction — is gone. Do not re-report as open.

## Medium — out-of-band negotiated price returns generic `VALIDATION_ERROR` (OPEN)

**Evidence (source-verified):** `tools/registry/advanced-systems.ts:599-609` returns `VALIDATION_ERROR` for an agreed price outside the 0.5×–2× band. A search of `src/farmbench/tools/tool-codes.ts` this pass found no dedicated `PRICE_OUT_OF_BAND` code (only unrelated `WAGE_OUT_OF_BAND`/`ROOT_STORAGE_SETTING_OUT_OF_BAND`).

**Impact:** an agent cannot branch on a stable specific code for a well-formed but out-of-band offer; it is indistinguishable from malformed-argument failure.

**Fix:** add `PRICE_OUT_OF_BAND` to `TOOL_RESULT_CODES` and `DOMAIN_REJECTION_CODES` in `src/farmbench/tools/tool-codes.ts`, return it from `settle_negotiated_sale`, keep `agreedPriceCents`/`marketMarkCents` in `data`, and add a boundary-inventory assertion for the new literal.

## Design — no declared-conflict flag on negotiation session views (OPEN)

**Evidence (source-verified):** `publicNegotiationSessions` exposes `counterpartyKind`, `relationshipScore`, `relationshipFactor` but no declared conflict; `info-network.ts#adviceObservation` publishes `conflictOfInterest` only for advice sources.

**Impact:** conflict posture is visible on one surface but not where negotiations are inspected; the doc's "declared conflicts remain visible" is only partially satisfied.

**Fix:** add a state-derived `declaredConflict` boolean to the public session projection, sourced from the counterparty profile's conflict flag, never from caller text.

## Verified guards (not findings)

- Reservation and opening quote seeded from seed/session/day/profile (source-verified).
- Caller `reserve`, `fairPriceCents`, `bidSpreadFraction`, `relationshipScore` overrides reported in `ignoredArgs` (source-verified).
- `negotiatedSalePriceWithinBand` rejects 0.1×/10× and accepts 0.5×–2× (source-verified this pass).
- Field-level redaction holds: serialized projection lacks the reservation literal (runtime-probed).

## Now-fixed items

- **High — reservation reconstruction via published concession schedule**: fixed in `d65e9624` (historical counterparty counters redacted); verified by fresh runtime probe.
