# Verification record: Sunflowers (`sunflower`)

**Verdict**: Partially functional. **Technical**: Partially functional - lb-denominated sale, hive boost and oilseed self-heating have live callers; no Ky overlay and a grain-only harvest grade ceiling remain. **Economic**: Not verifiable - no probe of 2,200 lb x 25 cents/lb through a dispatcher; no paid-hive ROI measurement.

## What was done

- Read the cited non-test `lat.md/*.md` implementation-map docs, root `README.md` and `CHANGELOG.md`.
- Read current source files directly (catalog JSON, `catalog/`, `engine/`, `tools/`, `core/`, `state/`) and searched every named helper for a live caller.
- Recomputed crop identity, seed population, GDD, window/final day, moisture/test-weight bands and specialty-programme resolution from source.
- Recorded stale citations and absent callers as findings.

## What was NOT done

- No `bun test`, full check chain, live model provider, or fixed-seed public-dispatcher probe (no explicit operator authorisation).
- No claim of runtime success; no profitability measurement for this crop. Every runtime-dependent claim is labelled **not re-probed**.
- `plans/` and `deferred/` were not consulted for current status, per the prompt.

## Evidence labels used in this audit

| Label | Used for |
|---|---|
| source-verified | current source symbols, constants, callers and catalog data read directly |
| committed-artifact | catalog yield/price reference values (dated illustration, not realised revenue) |
| historical | prior audit text / plan text that was not used to establish current status |
| runtime-probed | none in this audit |

## Reproducibility

- Persona recorded in `README.md`: seed `farmbench-crop-audit-sunflower`, ruleset `standard`, opening `standard`, horizon 365 days.
- To convert any "not re-probed" item to runtime-probed, run an authorised fixed-seed dispatcher playthrough and assert the exact code/state deltas listed in each finding regression scenario.
