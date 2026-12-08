# Stage 1 - Program identity

**Verdict: Fully functional.**

`feed_disaster` has a live definition in `DISASTER_PROGRAMS` and a live filing/claim
tool pair. Its rate and pool come from the authoritative constants shared with the
engine, and a caller-supplied rate is never read.

## Evidence matrix

| Gate | Tool / action | Symbol (file:line) | Evidence |
| --- | --- | --- | --- |
| Exposed | `feed_disaster` definition | `src/farmbench/tools/registry/programs.ts:88-100` | source-verified |
| Exposed | rate/pool constants | `src/farmbench/engine/disaster-aid.ts:22-40` | source-verified |
| Exposed | documents | `disaster-aid.ts:46-58`; `programs.ts:93` | source-verified |
| Reachable | `claim_disaster_aid` | `src/farmbench/tools/registry/disaster-aid.ts:82-324` | source-verified |
| Reachable | `file_disaster_aid_documents` | `src/farmbench/tools/registry/logistics.ts:2109-2191` | source-verified |
| Reachable | `get_disaster_aid_status` | `src/farmbench/tools/registry/quotes.ts:893-926` | source-verified |
| Executed | no rate argument is read; payment uses constants | `disaster-aid.ts:482-489` | source-verified |
| Executed | `apply_grant` refuses feed aid | `programs.ts:299-315` | source-verified |

## Trace

- **Public tool/action and schema**: `claim_disaster_aid` (action `claim_disaster_aid`,
  phase `M/A/E`), `file_disaster_aid_documents` (phase `M/A/E`),
  `get_disaster_aid_status` (observe, read-only, phase `*`).
- **Registration/availability**: no `prerequisite`; all are provider-visible
  (`registry.ts:751-768`).
- **Handler**: `claim_disaster_aid` reads `kind`, `eventId`, optional `fieldId`,
  `lossDay`, `reportedDay`, `acres`, `filedDocuments` (`disaster-aid.ts:92-118`).
- **Engine mutation**: no mutation on identity; the definition feeds
  `evaluateDisasterAid` only through the dedicated claim path.
- **Scheduler/Night**: `grantReceiptsNight` (`src/farmbench/engine/finance/transfers-night.ts:224-287`),
  composed at `finance-system.ts:186`.
- **Persisted state**: none for identity.
- **Observation**: `get_disaster_aid_status` publishes pool, docs, max acres
  (`quotes.ts:903-923`).
- **Ledger/NAV**: none until a claim is approved.

## Notes

`DISASTER_PROGRAMS.feed_disaster` (`programs.ts:88-100`) is no longer reachable from
`apply_grant` because of the explicit `UNSUPPORTED` gate at `programs.ts:299-315`, but it
is not dead: `close_program_documents` reads it at `programs.ts:1301-1303` to derive
required documents (FD-05, corrected in the enhancement pass). The constants it
references remain the live authority for the claim path.
