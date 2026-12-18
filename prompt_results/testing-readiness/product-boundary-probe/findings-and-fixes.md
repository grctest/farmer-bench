# Findings and fixes - product-boundary probe

Ranked by severity. No guard weakened, no fixture edited.

## F1 - MEDIUM: caller-attested refuge acres are consumed and persisted on the first order

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/input-market.ts#refugeOrderGate` (`useAttestation = !persistedIdentity`, 1271-1275; `persistedViaAttestation`, 1320) and the `order_input` identity write (869-874); doc claim in `lat.md/tools.md` line 53.
- **Why it matters:** an agent can self-attest `refugeAcres`/`refugeTotalAcres` to clear the 20% refuge gate for a trait-seed order; the values are then persisted as if measured. The docs tell a reader caller values are ignored and only the persisted seam is checked. This is a self-attested compliance seam, not a hidden constant, but it is exactly the "plausible invented value" the prompt tries to substitute.
- **Fix:** either correct the docs to say attestation is accepted only when nothing is persisted (and is then persisted), or require refuge to come from planted field history and return `REFUGE_REQUIRED` otherwise. Prefer the latter for a compliance gate.
- **Regression scenario:** positive - a signed contract plus persisted planted refuge passes. Negative - a caller-only attestation must return `REFUGE_REQUIRED` and write no identity.

## F2 - LOW: the fish price keeps an engine fallback beside the catalog authority

- **Evidence class:** source-verified, runtime-probed.
- **Where:** `src/farmbench/engine/animal-enterprises.ts#fishProvisionalPrice` (80-108) and `#FISH_CENTS_PER_LB` (65).
- **Why it matters:** the catalog row wins in a normal run (runtime: `source: "catalog"`, 500c/lb), but a missing or invalid row silently falls back to the same hard-coded number, so a broken register stays invisible except for the `source` tag. `lat.md/marketing-channels.md` documents this fallback as intentional.
- **Fix:** in a normal run, return a refusal (for example `SOURCE_UNAVAILABLE`) when the catalog row is absent, keeping the constant for tests/offline callers; or keep the fallback and add a fallback warning through `core/fallback-warnings.ts` so it is observable.

## F3 - LOW: four orchard profiles' calibration constants are unregistered engine literals

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` (113-199): bearing ages 4/3/3/5, yields, prices, establishment/prune/thin costs. Only `perennial-fast-bearing-yield-price` (strawberry) appears in `src/farmbench/catalog/source-register.ts` (1425-1438).
- **Why it matters:** the prompt targets exactly these "left as product decisions" numbers. They are published and used consistently, but a reader cannot tell a sourced figure from an invented one, and no calibration band covers them. `lat.md/crops.md` calls them published profiles without flagging provenance.
- **Fix:** register each profile constant in the source register (or mark them explicitly provisional like the strawberry entry) so provenance and calibration coverage see them.

## F4 - INFO: `NOT_IMPLEMENTED` is registered but never emitted

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/tool-codes.ts` line 342; no handler emitter (only `tools/registry.ts` line 130 mentions the placeholder branch).
- **Why it matters:** intentionally absent seams use generic codes, so an automated reader cannot distinguish "product decision pending" from an ordinary domain refusal.
- **Fix:** either emit `NOT_IMPLEMENTED` from the documented-absence seams or remove it from the inventory; if kept, add it to `DOMAIN_REJECTION_CODES` so it surfaces as `rejected` rather than a harness fault.

## Checks that held

- `yearsToBearing` is profile-derived against the explicit `PERENNIAL_RUN_HORIZON_YEARS` = 1; no arbitrary bearing age is returned, and harvest refuses `NOT_BEARING`.
- `get_perennial_profiles` reports the horizon outlet (`inHorizonSaleOutlet`) and `noMonetizationPath`, so a juvenile block's economics are disclosed rather than invented.
- The fish catalog row (500c/lb) wins in a normal run; settlement reads one resolver; the calibration band pins the same value.
- `refugeComplianceMet` rejects invalid acres/total and enforces the 20% share; persisted identity overrides later caller values.
- No probed seam returned a silent success with an invented constant.
