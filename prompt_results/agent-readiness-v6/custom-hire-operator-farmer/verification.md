# Verification

## Scope and header

- Prompt: `prompts/scenario-prompts/26-custom-hire-operator-farmer.md`
- Ruleset: `realism_v1`; opening: canonical standard; horizon: 365 days; seed: fixed seed 1 designated, no run executed.
- Runtime: **not re-probed** - source-only audit; no test suite, check chain, app run or model provider used.

## Evidence classes

| Class | Use |
| --- | --- |
| `source-verified` | Every matrix row, from current `src/farmbench` and `lat.md`. |
| `committed-artifact` | Prior F26-01/F26-02 used as leads; re-derived from source. |
| `runtime-probed` | None. |
| `historical` | None used for current status. |

## What was read

- `lat.md/` non-test sections relevant to custom hire: `enterprise-economics`, `machinery-labor`, `community-welfare`, `scheduler`, `finance`, `finance-night`, `tool-catalog`, `tool-plumbing`, `tool-domains`; plus `README.md` and `CHANGELOG.md`.
- Source: `engine/custom-job-market.ts`, `engine/ancillary-income.ts`, `engine/contractor-capacity.ts`, `engine/coop-system.ts` (contractor bookings), `engine/finance.ts` (custom-work standing/sale), `engine/reputation.ts`, `engine/community.ts`, `engine/machinery.ts`, `engine/machinery-system.ts`, `engine/equipment-acquisition.ts`, `engine/shop.ts`, `engine/scheduler/capacity.ts`, `engine/labor-system.ts` (Night booking settler), `engine/observe-alerts.ts`, `tools/registry/market-channels.ts`, `tools/registry/finance.ts`, `tools/registry/machinery.ts`, `tools/registry/machinery/hire-contractor.ts`, `tools/registry/shop.ts`, `tools/registry/community.ts`, `tools/input-schema-fallbacks.ts`.

## Verdict basis

- **Technical: Partially functional.** Every stage has registered entries, live handlers and engine/Night consumers; F26-01 is resolved; two Low items remain; no stage is runtime-proven.
- **Economic: Not verifiable.** No fixed-seed 365-day run was executed.

## Limitations

- Static reading proves wiring and defects, not runtime success.
- No hashes, NAV or profit figures are reported because none were produced.
- F26-A is conditional on field/parcel ids; the mismatch with the prefix-stripped standing path is proven, the end-to-end consequence is not runtime-probed.
