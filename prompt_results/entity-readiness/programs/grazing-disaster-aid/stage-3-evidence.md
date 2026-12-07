# Stage 3 - Evidence

**Verdict: Partially functional.**

Acreage is bounded by state field/pasture acreage, but the `pasture_records` document is
just a caller-supplied string validated against a fixed id list - it is not derived from
any persisted pasture record - so a hand-built document id can self-attest the pasture
side of the loss.

## Evidence matrix

| Gate | Tool / action | Symbol (file:line) | Evidence |
| --- | --- | --- | --- |
| Exposed | allowed document ids | `disaster-aid.ts:45-50` | source-verified |
| Executed | known-document check | `logistics.ts:2143-2149`; `disaster-aid.ts:385-388` | source-verified |
| Executed | acreage bounded by fields + pastureAcres | `logistics.ts:2150-2156`; `disaster-aid.ts:110-119`, `:438` | source-verified |
| Executed | filing acres/loss day are authoritative for the claim | `disaster-aid.ts:403-432` | source-verified |
| Effective | no check that pasture exists on the claimed field | `disaster-aid.ts:110-119` (farm-wide sum) | source-verified |
| Observable | `INVALID_ACRES`, `INVALID_LOSS` | `logistics.ts:2150-2156`; `disaster-aid.ts:420-447` | source-verified |

## Trace

- **Public tools**: `file_disaster_aid_documents`, `claim_disaster_aid`.
- **Handler**: filing validates document ids and farm-wide acreage
  (`logistics.ts:2127-2176`).
- **Engine mutation**: `recordAidFiling` (`disaster-aid.ts:88-108`).
- **Scheduler/Night**: `grantReceiptsNight`.
- **Persisted state**: `extendedSystems.aidFilings`.
- **Observation**: `INVALID_ACRES`/`INVALID_LOSS`.
- **Ledger/NAV**: none until claim.

## Notes

`farmAcreageForAid` sums `field.acres + field.pastureAcres` (`disaster-aid.ts:110-119`),
so a grazing claim can be sized against total farm acreage even if no field has pasture
acres. `pasture_records` is only a membership test against `DISASTER_AID_DOCUMENT_IDS`.
