# Stage 1 - Catalog identity

**Verdict: Fully functional.**

## Evidence matrix

| Item | Evidence |
| --- | --- |
| One control catalog | `SECURITY_CONTROLS` (lighting, alarm, lock, gps_tracker) with cost, coverage, power need, persistence - `src/farmbench/engine/farm-security.ts:22-51` (source-verified) |
| Bounded count | `MAX_SECURITY_CONTROLS = 12` - `farm-security.ts:57` (source-verified) |
| Caller-declared control rejected | `isSecurityControlId` uses `Object.hasOwn`; registry returns `UNKNOWN_PRODUCT` - `farm-security.ts:109-111`; `src/farmbench/tools/registry/farm-security.ts:32-34` (source-verified) |
| Site validation | `isValidSecuritySite` only accepts `yard`, a structure, field or land parcel - `farm-security.ts:113-121` (source-verified) |
| Tool exposed | `install_security_control` - `registry/farm-security.ts:20-61` (source-verified) |

## Trace

`install_security_control` -> `isSecurityControlId` -> `installSecurityControl`. The
catalog is closed; a caller cannot invent a control id or a site.
