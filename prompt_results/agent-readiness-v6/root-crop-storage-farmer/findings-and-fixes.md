# Findings and fixes - root-crop storage farmer

Source-only audit; no runtime probe. F24-01 is retained because current source still supports it.

## F24-01 (High) - `store_root_crop` grants a caller-chosen protected clamp for free

- Claim (source-verified): `store_root_crop` (`src/farmbench/tools/registry/storage.ts:2784`) reads `clampCondition` from the caller and maps `frostProtection: true` to `'protected'` (`:2832-2838`), then persists it into the lot's `storageQuality` (`:3034,3063`) without any ledger charge. The engine's priced protection path is the separate `manage_storage action=protect_clamp` (`:2381`) which charges for `protectClampLot` (`src/farmbench/engine/crop-quality.ts:2557`, +0.1 storability to the 0.95 cap). A structure is required (`activeStructure`), so the defect is the free protection regime, not free storage.
- Effect: an agent can skip the paid clamp-protection order and still get the lowest rot multiplier (`ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` protected = 1), an economic exploit that understates storage loss and inflates NAV.
- Fix: in the `store_root_crop` handler, ignore a caller `clampCondition`/`frostProtection` (echo via `ignoredArgs`) and admit only `'frozen' | 'wet' | 'warm'` as observed cellar states; require `protect_clamp` to set `'protected'` and raise storability. Alternatively charge the same protection fee at admission when `'protected'` is requested.
- Positive regression: passing `frostProtection: true` to `store_root_crop` no longer yields a protected clamp; only the paid action does, and the fee posts once.
- Negative regression: a lot stored without protection decays at the warm/wet multiplier and recomputes NAV lower.
