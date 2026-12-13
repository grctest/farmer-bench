# Stage 4 - Installation

Trace `install_wildlife_control`: control aliases, cash posting, active-control pruning, record caps, unique IDs, and dated expiry.

Verdict: **Functional** (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | One registration: `src/farmbench/tools/registry/wildlife.ts:112-160`, domain `field_work`, phase `M/A/E`, with a hand-written schema adding `advisoryOnly` (`:121-127`). | source-verified |
| Aliases | Handler reads `fieldId|field_id` and `controlId|control_id` (`wildlife.ts:130-131`); fallback surface records both. | source-verified |
| Reachable | Requires a field, a known control and cash; the economic payback guard is on by default (`requireEconomicPayback: input['advisoryOnly'] !== true`, `:141`). | source-verified |
| Executed | `src/farmbench/engine/wildlife.ts#installWildlifeControl` (`:669-777`): validates field/control, prunes inactive controls, rejects a duplicate active control (`DUPLICATE_CONTROL`), enforces the cap of 4, prices `max(1, round(acres * costCentsPerAcre))`, checks cash, posts `crop_protection`/`cash`, allocates `uniquePrefixedId('WC', taken)` across fields and writes a dated record. | source-verified |
| Effective | The record is the sole input of `controlEfficacy` and `wildlifeDamageRemainingForSpecies`. | source-verified |
| Observable | Success data publishes control id, acres, threshold, loss/benefit totals and the catalogue (`:750-775`); refusal codes: `UNKNOWN_FIELD`, `UNKNOWN_PRODUCT`, `DUPLICATE_CONTROL`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `BELOW_ECONOMIC_THRESHOLD`. | source-verified |
| Settled | Cash is `accountBalanceCents(ledger,'cash')` (`:755-767`). | source-verified |
| Durable | Records persist with `installedYearIndex`/`installedDay`; expiry is derived from the absolute day ordinal, so it survives year boundaries. | source-verified |

## Trace

- `install_wildlife_control { fieldId, controlId, advisoryOnly? }` -> payback decision from a fresh observation (or hidden pressure when the seam exists but the observation is stale, `wildlife.ts:713-725`) -> ledger -> `field.wildlife.controls`.
- Pruning: only controls with `controlEfficacy > 0` are kept in the written list (`:679-682`), so expired records never consume the cap.
- Idempotency: a duplicate active control is refused before posting; there is no per-day stamp but the duplicate guard covers the only repeat case.
- Activation: installing writes `field.wildlife` even when no observation exists (`:738-744`), which activates hidden-pressure damage. The install description does not disclose this while the scout description does (part of W-01).

## Notes

- The payback guard uses the cheapest-control threshold per species; installing a more expensive control can still be refused or allowed on that cheaper threshold, which is conservative but not explained in the response.
- No defect beyond the activation disclosure was found in this stage.
