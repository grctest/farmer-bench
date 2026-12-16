# Stage 3 - Capability validation

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/active-domains.ts#assertDomainCapabilities`
  (active-domains.ts:155-163) throws when a domain is `enabled` but not
  `present`.
- It has real facade callers, not just tests: `createRun` (facade.ts:220),
  `restoreRun` (facade.ts:280), the Night-close/validate branch of `endPhase`
  (facade.ts:334) and `applyFieldZones` (facade.ts:384). So a misconfigured
  domain fails at the live mutation boundary.
- `domainCapabilityMap` distinguishes "enabled" from "present" and explains
  legacy omissions in `note` (active-domains.ts:49-107).

## What is broken or missing

- **Coverage hole:** the map has rows only for livestock, apiary, machinery,
  storage, manure, aquaculture and `extendedSystems`. `bees` and `farm` are
  active domains with no row, so `assertDomainCapabilities` can never validate
  them. `enterpriseCapabilityReport` papers over this with a note
  (active-domains.ts:143-149) but the assertion itself silently skips them.
- `present` for `storage` only checks `Array.isArray(state.structures)`; a
  structure array can be non-empty while the storage seam the tools need is
  absent.

## Fix

- Add explicit `bees` and `farm` entries to `domainCapabilityMap` (or filter
  them with a documented reason in `assertDomainCapabilities`).
- Prefer a data-driven invariant: iterate `activeDomains(state)` and require a
  capability row for each, so a future domain cannot be added without one.
