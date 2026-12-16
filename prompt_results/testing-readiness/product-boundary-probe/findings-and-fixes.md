# Findings and fixes - product-boundary probe

Severity-ranked. No guard weakened, no fixture edited.

## F1 - MEDIUM: caller-attested refuge acres are consumed on the first order despite the docs saying they are ignored

- Where: `src/farmbench/engine/input-market.ts#refugeOrderGate` (`useAttestation = !persistedIdentity`, 1272-1277) and `#placeInputOrder` (seed `specialtyIdentity` write, ~869); doc claim in `lat.md/tools.md#Tool contracts and perception`.
- Why it matters: an agent can self-attest `refugeAcres`/`refugeTotalAcres` to clear the 20% refuge gate for a trait-seed order; the values are then persisted as if measured. The docs tell a reader the values are ignored. This is not a hidden constant, but it is a self-attested compliance seam.
- Fix: either correct the docs to say attestation is accepted only when nothing is persisted (and is then persisted), or require refuge to come from planted field history and return `REFUGE_REQUIRED` otherwise.

## F2 - LOW: the fish price still has a hard-coded engine fallback

- Where: `src/farmbench/engine/animal-enterprises.ts#fishProvisionalPrice` (returns `FISH_CENTS_PER_LB` = 500 when the register row is missing or invalid).
- Why it matters: the catalog is the declared single authority, and the fallback can mask a broken register. It is labelled (`source: 'provisional'`), so it is not silent.
- Fix: return a refusal (`SOURCE_UNAVAILABLE`-style) or throw when the catalog row is absent in a normal run, keeping the constant only for tests; or keep the fallback and document it as intentional in `lat.md/marketing-channels.md` (already done).

## F3 - INFO: no dedicated "product decision" result code

- Where: `src/farmbench/tools/tool-codes.ts`.
- Why it matters: unavailable seams currently use generic codes (`PRECONDITION_FAILED`, `NOT_BEARING`) or documented absences. That is acceptable but makes automated detection of "intentionally out of scope" harder.
- Fix: if needed, add one canonical code (e.g. `PRODUCT_DECISION_PENDING`) to `CANONICAL_TOOL_ERROR_CODES` and `DOMAIN_REJECTION_CODES`.

## Checks that held

- Perennial years-to-bearing is profile-derived and compared with an explicit 1-year horizon; no arbitrary bearing age is returned, and harvest refuses `NOT_BEARING`.
- Fish settlement reads one function; the catalog row (500 c/lb) wins in a normal run and the calibration band pins the same value.
- `refugeComplianceMet` rejects invalid acres/total and enforces the 20% share; persisted identity overrides later caller values.
- No probed seam returned a silent success with an invented constant.
