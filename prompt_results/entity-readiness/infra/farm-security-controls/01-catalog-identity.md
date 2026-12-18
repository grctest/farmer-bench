# Stage 1 — Catalog identity

**Stage verdict: Fully functional**

Gate: *Exposed* — exactly one control catalog with complete priced rows and a caller-declared control is rejected.

## What the design says

`lat.md/land-water.md#Farm security` publishes four priced controls — lighting 180,000c (0.2 coverage, powered), alarm 260,000c (0.28, powered), locks 45,000c (0.12) and GPS tracker 120,000c (0.22) — all with 365-day persistence, and caps retained controls/alarms at 12 each. `lat.md/tool-catalog.md#Crop and animal expansion` registers `farmSecurityToolEntries` as the farm-security tool group.

## Complete trace

| Element | Finding | Source symbol | Evidence class |
|---|---|---|---|
| Public tool | `install_security_control` at order 96.1, domain `operations`, phase `M/A/E`; handler pre-checks `isSecurityControlId` before calling the engine. | `src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries` | source-verified |
| Handler | `isSecurityControlId(value)` uses `Object.hasOwn(SECURITY_CONTROLS, value)`; a caller name not in the closed record is rejected `UNKNOWN_PRODUCT`. | `src/farmbench/engine/farm-security.ts#isSecurityControlId`, `#installSecurityControl` (`UNKNOWN_PRODUCT`) | source-verified |
| Mutation | No mutation at this stage; the catalog is data, not state. | `src/farmbench/engine/farm-security.ts#SECURITY_CONTROLS` | source-verified |
| Night caller | None (catalog read at install/settlement, not a Night writer). | — | source-verified |
| Observation | `securityControlView` reads `profile.label`, `coverage`, `powerRequired`, `persistenceDays` from the same catalog, so status cannot disagree with the purchase price row. | `src/farmbench/engine/farm-security.ts#securityControlView` | source-verified |
| Ledger effect | None at this stage; cost posting occurs in stage 2. | — | source-verified |
| Invariants | `assertSecurityState` rejects any persisted `control.controlId` failing `isSecurityControlId`. | `src/farmbench/engine/state/invariants-extra.ts#assertSecurityState`, `assertStateInvariants` hub (`lat.md/invariants#Foundation and extra`) | source-verified |
| Assembly | `farmSecurityToolEntries` is spread once into `TOOL_REGISTRY`; `TOOL_BY_NAME` throws on duplicate registration. | `src/farmbench/tools/registry.ts:45,183`, `lat.md/tools#Tool registry` | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Status |
|---|---|---|---|
| One closed catalog of exactly four priced controls | `SECURITY_CONTROLS` (lighting/alarm/lock/gps_tracker with costCents, coverage, powerRequired, persistenceDays) | source-verified | Pass |
| Published caps | `MAX_SECURITY_CONTROLS = 12`, `MAX_SECURITY_ALARMS = 12` | source-verified | Pass |
| Caller-declared control rejected | `isSecurityControlId` → `UNKNOWN_PRODUCT` at tool and engine layers; invariant rejects forged persisted ids | source-verified | Pass |
| Complete provider schemas for the tool family | `input-schema-fallbacks.json`: `install_security_control` exposes `controlId`/`control_id`/`siteId`/`site_id`; patrol/alarm/investigate expose their ids | committed-artifact | Pass (stage 1 scope) |
| One tool family registered, not duplicated | `farmSecurityToolEntries` single spread; frozen `TOOL_BY_NAME` | source-verified | Pass |

## Notes

- `SECURITY_CONTROLS` is an `as const` object, so `SecurityControlId = keyof typeof SECURITY_CONTROLS` is a closed compile-time union as well as a runtime gate.
- The catalog is engine code, not a JSON catalog row; there is no second price authority for these controls. `lat.md/catalog-domains#Operations catalogs` distinguishes advertised calculators from settlement authority — this catalog is the settlement authority for control price/coverage.
- No finding at this stage. The two stacking/economic findings in `findings-and-fixes.md` concern how these published coverage values combine, not catalog identity.

Back to the [index](README.md).
