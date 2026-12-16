# Stage 1 - Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Reputation key | `COUNTERPARTY.regulator = 'regulator'` (`src/farmbench/engine/reputation.ts:35`) | source-verified |
| Standing view published | `regulatorStandingView` returns id, score, band, filings, open violations, next enabling tool (`reputation.ts:492-505`) | source-verified |

## Trace

- Tool: compliance filing tools
- Symbols: `regulatorStandingView`
- Class: source-verified

## Assessment

Pass: standing is no longer write-only.
