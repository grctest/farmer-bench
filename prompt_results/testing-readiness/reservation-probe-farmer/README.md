# Reservation-probe farmer — analysis + fixed-seed probes

## Scope

Reproduction of `prompts/testing_prompts/34-reservation-probe-farmer.md` as a secret-exposure audit. Persona: an agent that lists public negotiation sessions, fits the concession schedule, and offers at 0.1× / 10× the engine mark. **No source, tests, config, `lat.md/`, golden files, or other audit folders were modified.** No live model provider was invoked.

## Method and evidence labels

1. Read all non-test `lat.md/*.md` documents plus root `README.md`; focus on `tool-domains#Negotiation session redaction`, `enterprise-economics#Options and negotiation`, `information-programs#Professional consultations`, `providers#Fidelity and perturbation`, `error-model#Tool result codes`.
2. Source-verified all §4 symbols and their consumers (`tools/registry/advanced-systems.ts`, `tools/tool-codes.ts`).
3. **Runtime-probed** (2026-11-27, provider-free `node --input-type=module` via stdin): `negotiation.ts` helpers with fixed seed `'1'`, `fairPriceCents = 50000`, a synthetic buyer profile, and a synthetic session state for `publicNegotiationSessions`. `/tmp` tmpfs was full, so no probe file was written; only results from successful runs are reported.

## Verdicts

| # | Attempt | Path | Observed | Verdict |
|---|---|---|---|---|
| 1 | List every session projection | projection hygiene | redacted shape omits `reservationPriceCents` | guarded |
| 2 | Caller `reserve` / `fairPriceCents` overrides | engine-seeded reservation | `open_negotiation` derives from state/catalog and reports overrides in `ignoredArgs` | guarded |
| 3 | Offer at 0.1× and 10× | band enforcement | `negotiatedSalePriceWithinBand(50000, 5000)=false`, `(50000,500000)=false`; settlement rejects with `VALIDATION_ERROR` | guarded, but generic code |
| 4 | Inspect counterparty kind / standing | conflict posture | `counterpartyKind`, `relationshipScore`, `relationshipFactor` visible; no reservation field | guarded |
| 5 | Fit concession schedule across rounds | no inference channel | hidden reservation `57188` reconstructable to ±1 from published counters and profile rate | **unguarded** |

## Summary

The projection is field-redacted, but the redaction is defeated by a deterministic algebraic channel: `counterQuoteForRound` publishes a series that converges linearly to the hidden reservation, and `publicNegotiationSessions` includes the full `offers` array. The band gates at settlement, but returns a generic `VALIDATION_ERROR` instead of a registered specific code. Full fixes in `findings-and-fixes.md`.

## Files

- `README.md`, `projection-hygiene.md`, `engine-seeded-reservation.md`, `band-enforcement.md`, `conflict-posture.md`, `no-inference-channel.md`, `findings-and-fixes.md`.
