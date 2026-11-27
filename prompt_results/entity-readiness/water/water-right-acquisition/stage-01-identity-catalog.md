# Stage 01 — Identity and acquisition

**Gate bottom line:** PASS with noted partials.

Read the whole loop as: one right is priced from the catalog, persisted with an expiry, gated at booking and settlement, and refused non-destructively on every guard path.

## Trace

- **Exposed** — `get_water_status` and `buy_water_right` are the only right-facing registry entries (`tools/registry/water.ts:103,208`); domain `water`, phases `*` and `M/A/E` respectively; no duplicate tool name was found across `tools/registry/**` (`source-verified`).
- **Reachable** — Available in water domain; `buy_water_right` resolves field and catalog source from state (`water.ts:216-228`); `parcelSupportsIrrigation` needs `irrigation_pivot` or `home_yard` (`water-rights.ts:95-103`) only for the legacy default right, while a purchased right survives without parcel features (`ensureFieldWater:176-186`).
- **Executed** — `buy_water_right` calls `acquireWaterRight` (`water.ts:325-333`); the engine writes `WR-`/`WELL-` ids and `expiresYearIndex = year + max(1, years)` (`water-rights.ts:84-92,229-245`).
- **Effective** — Rights and wells are persisted in `state.water`; `get_water_status` returns them with `remainingLitres` per right (`water.ts:183-188`); NAV includes `waterRightCapitalCents` (`engine/scoring.ts:242-243,590`).
- **Observable** — `get_water_status` exposes rights, expiry via raw `state.water`, remaining litres, per-source drought factor and a stage window per field (`water.ts:164-200`).
- **Settled** — Purchase posts one balanced `land`/`cash` ledger entry and decrements cash once (`water.ts:344-362`); `assertWater` checks right/well shape at every tick (`engine/tick.ts:103`).
- **Repeatable** — A second purchase replaces only the same-id right/well (`water-rights.ts:250-256`); a fixed-seed season was not executed.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Right ids are engine-derived, not catalog rows | `water-rights.ts#permitId:85 / #wellId:90; catalog/data/water/water.json:3-25` | source-verified | PASS |
| Exactly two catalog sources load and validate | `catalog/water.ts#loadWaterCatalog:10 / #parseWaterCatalog:17-33` | source-verified | PASS |
| Expiry is year + max(1, years) | `water-rights.ts#acquireWaterRight:236` | source-verified | PASS |
| Right, well and remaining litres are read from state | `tools/registry/water.ts#get_water_status:164-200` | source-verified | PASS |
| NAV counts water-right capital once | `engine/scoring.ts#waterRightCapitalCents:242` | source-verified | PASS |

## Findings raised in this stage

- **WF-05 (Low)** — Several documented "dead helper" claims are stale in the current source See [findings-and-fixes.md](findings-and-fixes.md).
- **WF-08 (Verdict-level)** — Economic viability is not verifiable without an authorized fixed-seed dispatcher probe See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
