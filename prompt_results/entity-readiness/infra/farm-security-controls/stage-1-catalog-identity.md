# Stage 1 — Catalog identity

**Stage verdict:** Functional
**Findings:** none
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Priced control catalog | `farm-security.ts#SECURITY_CONTROLS 22-51` | source-verified |
| Caller control rejected | `farm-security.ts#isSecurityControlId 109-111` | source-verified |
| Tool validates id | `tools/registry/farm-security.ts 32-34` | source-verified |

## Complete trace

- **Exposed:** one install/patrol/alarm/investigate/status family; forward+alias args accepted
- **Reachable:** `Object.hasOwn` gate rejects caller-declared controls before cash moves
- **Executed:** typed `SecurityControlId` reached the engine
- **Effective:** four covered controls with published cost, coverage, power need and 365-day persistence
- **Observable:** `get_security_status` reports controls and deterrence
- **Settled:** catalog is static, no cash at identity stage
- **Repeatable:** closed catalog cannot be extended by a caller

## Fix / next step

No fix required.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `farm-security.ts#SECURITY_CONTROLS`, `isSecurityControlId`. No dispatcher probe, live provider, `bun test` or full suite was run.
