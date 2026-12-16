# Stage 2 — Exposure

Question: does `rootFrostExposureLossPct` derive loss from the night's minimum temperature and whether the lot is protected?

## What works

- **source-verified** `rootFrostExposureLossPct(tMinC, protectedClamp)` returns 0 for a protected clamp, a non-finite value or a non-freezing night, and otherwise `clamp(-tMinC × 0.005, 0, 0.05)` - i.e. 0.5% per sub-zero degree, capped at 5% per night.
- **source-verified** the input `tMinC` comes from the live weather read in the agronomy Night pass, not from a caller.
- **source-verified** the share is applied as `keep = 1 − lossPct` to both quantity and value.

## Gaps

- The cap of 5% means any night below −10 °C is identical to −10 °C; a severe cold snap is under-priced.
- Exposure ignores duration, soil/structure insulation, and lot size - only the minimum temperature and the protected flag matter.
- Only lots with an existing `storageQuality` record are exposed; a root lot stored without one is immune.

## Fix

- Scale by structure insulation/condition and expose any root lot (default a storage-quality record at intake) so immunity cannot be accidental.
