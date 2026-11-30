# Findings and fixes — farm security controls (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` only (2026-11-30). Open findings are **source-verified**; prior packs are **historical/committed-artifact**. No runtime provider, dispatcher probe, `bun test` or full suite was run. 2 finding(s) remain open; every previously-open finding now closed by current source is listed under **Resolved since the prior audit** with its exact closing symbol.

## Open findings (still present in current source)

## F-S1 [Medium] duplicate control install is not refused and stacks coverage

**Evidence (source-verified).** `installSecurityControl` (`farm-security.ts` 196-258) generates its id with `uniqueNoticeId('SEC-...', controls)` (214), so installing the same `(siteId, controlId)` twice produces two distinct records, debits the full price twice and multiplies coverage twice. The tool (`tools/registry/farm-security.ts` 28-43) only checks `isSecurityControlId` and forwards to the engine. The factor floor (0.05) bounds the effect, but the duplicate is not a specific, non-destructive rejection as the stage gate requires.

**Fix.** In `installSecurityControl`, reject when `controls` already contains the same `(siteId, controlId)` with code `DUPLICATE_CONTROL`; echo both keys and post no cash.

**Regression.** + second install of the same control at the same site → `DUPLICATE_CONTROL` with unchanged cash/controls; − a different control or site installs normally.

## F-S2 [Medium] economic viability not established

**Evidence (source-verified).** Purchase cost, patrol/investigation cost and the deterrence→theft-loss channel are source-verified, but no fixed-seed 365-day run was executed and no entity-level margin was computed.

**Fix.** Add a seeded season scenario booking control purchases, patrols and theft events and report marginal deterrence value.

**Regression.** + realized loss falls by the published factor and margin reconciles to ledger; − omitting controls yields the higher documented loss.

## Resolved since the prior audit

- **Resolved status.** No prior finding was resolved for this audit: F-S1 and F-S2 both reproduced on current source and were not silently closed.

No source, test, catalog, config, prompt or `lat.md/` file was modified during this renewal.
