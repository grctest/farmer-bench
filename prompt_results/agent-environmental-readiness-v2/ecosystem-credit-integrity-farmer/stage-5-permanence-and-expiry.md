# Stage 5 — Permanence and expiry

Question: do credits actually get clawed back and expired, with live callers?

## Design intent

`lat.md/validity.md` defines permanence clawbacks and record expiry as part of what the simulation settles.

## What works (source-verified)

- `ecosystemPermanenceClawback` (`ecosystem-markets.ts:590`) and `expireEcosystemRecords` (`:449`) / `expireEcosystemRecordsForState` (`:477`) are real mutations. **Live callers confirmed:** `cancelEcosystemEnrollmentRecord` is called from `tools/registry/programs.ts:940`; `expireEcosystemRecordsForState` from `engine/compliance.ts:250`. The prompt's paper-only hypothesis is rejected again.

## What is broken / missing for an AI agent

- No mechanic gap remains at this stage. The only adjacent risk is the NAV settlement marker (stage 6), which is a string rather than a typed stamp.

## How to fix

Keep the live callers; fix the typed settlement stamp in stage 6.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Clawback (:727) and expiry (:581) have live callers; resolved this pass.
