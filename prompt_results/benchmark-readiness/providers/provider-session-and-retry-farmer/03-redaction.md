# Stage 3 — Redaction

## Documented contract

`lat.md/providers.md#Provider contract` says `redactProviderText` strips `sk-or-`, `sk-ant-`, `ghp_` and `Bearer` token shapes plus configured secrets before diagnostics reach a log.

## What works

- `src/farmbench/providers/types.ts#redactProviderText` replaces each configured secret with `[REDACTED]`, then applies regexes for `sk-or-…`, `sk-ant-…`, `ghp_…` and `Bearer …` (case-insensitive).
- `src/farmbench/providers/session.ts#responsePreview` redacts provider response text before retaining it, and `classifyProviderError` redacts the message before wrapping it in `ProviderError`.
- `tests/unit/providers/provider-contract.test.ts` includes `redacts secrets from provider diagnostics` and passes.

## Broken or missing

- No defect found. Secret redaction is applied at classification, preview and log boundaries.

## Fix

- None required.
