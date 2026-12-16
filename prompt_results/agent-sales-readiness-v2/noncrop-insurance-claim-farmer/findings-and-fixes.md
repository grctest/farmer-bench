# Findings and fixes - non-crop insurance claim

Severity: Critical / High / Medium / Low. Every finding cites a file/symbol pair and caller chain. No runtime probe was executed; probe convention `--seed 1`.

## Low

### F68-1 - Policy terms live in a delimited string namespace
- `src/farmbench/engine/non-crop-insurance.ts#encodeNonCropPolicy` (`:411-450`) writes a delimited marker into `programsState.applications`; `#decodeNonCropPolicy` (`:452+`) returns null on any malformed entry, so a bad write silently removes a policy from every consumer (premium settlement `settleDueNonCropPremiums:762-777`, coverage checks `programs.ts:1103-1127`).
- Fix: use a typed state seam or a versioned prefix with an invariant that every non-crop application decodes.

### F68-2 - Claim settlement key is per policy, not per event
- `nonCropSettledClaimKey(policyId, reference, yearIndex)` guards duplicates (claim path `insurance.ts:1547-1564`), but two policies covering the same asset/event each have their own key.
- Fix: include the loss reference in a farm-wide settled set so one event pays once.

### F68-3 - Non-crop claims pay immediately
- `insurance.ts:1608-1624` posts cash at claim time, while crop claims carry a provisional adjuster hold (`insurance-engine.ts` claim workflow). Consistent with the tool description, but noted for parity.

## Passing checks (no finding)

- Encode/decode round trip with null on malformed input (`non-crop-insurance.ts:411-490`).
- Coinsurance proportional recovery at the 80% requirement (`:32-96`; live at `insurance.ts:1178-1200`, `:1577-1586`).
- 30-day notice window from observed loss day; caller dates ignored (`:98-116`; `insurance.ts:1174`, `:1566`).
- Loss bounded by state evidence; caller hint can only lower it (`:697-726`).
- One settlement posting with a persisted key (`insurance.ts:1547-1639`).
- `eventMagnitude` bounds event loss (`events-breadth.ts`, consumed by `deriveNonCropLossCents`).
