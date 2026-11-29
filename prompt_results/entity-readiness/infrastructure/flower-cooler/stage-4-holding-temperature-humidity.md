# Stage 4 — Holding temperature and relative humidity

**Stage verdict:** Functional
**Findings:** F-C5
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Setpoints on cooler | `infrastructure-assets.ts#flowerCoolingGate 305-354` | source-verified |
| Caller keys ignored | `tools/registry/storage.ts 1091-1098` | source-verified |

## Complete trace

- **Exposed:** `hold_flowers`
- **Reachable:** serviceable cooler
- **Executed:** setpoints read from structure with spec defaults
- **Effective:** stamped to lot `storageQuality` with `holdingSource:'cooler'`
- **Observable:** setpoints returned
- **Settled:** no cash posting
- **Repeatable:** warm hold can be corrected by re-holding to a cooler

## Fix / next step

Nightly decay still reads stamped lot values rather than live cooler condition (F-C5).
