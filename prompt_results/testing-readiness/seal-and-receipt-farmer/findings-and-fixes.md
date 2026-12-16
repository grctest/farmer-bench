# Findings and fixes - seal-and-receipt farmer

Ranked by severity; all evidence source-verified in this checkout. No runtime
probe was possible (Bun is not installed in this environment).

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F1 | Low | `assertPublicArtifactDisclosesNoSeed` (`src/farmbench/runner/results.ts:777`) scans for seed strings only when the caller passes them; with the default empty list it checks private-key stripping only. `src/farmbench/season/reports.ts:633` calls it with no seeds before writing a season report, while `writeLeaderboard` (`results.ts:1410`) and the disclosure helpers do pass seeds. A seed embedded under an unlisted key or in an innocent string field could therefore reach the report artifact. | In `writeSeasonReport`, resolve the committed publication seeds for the season (as `writeLeaderboard` does) and pass them; or make the seed list a required argument so every public writer must state its seeds. |
| F2 | Low | `PRIVATE_ARTIFACT_KEYS` is an exact, case-sensitive key set. A field named `Seed`, `SEED`, `api-key` or `token` is not stripped, and `redactProviderText` only removes provider-shaped tokens, not arbitrary seed strings. | Compare normalized key names (lowercase, strip `-_`) against a normalized set, and add `token`/`secret`/`credential` families; keep the explicit uppercase env names. |
| F3 | Info | `elevatorSettlementTicketId` defaults `workOrderId` to `manual`, so every manual settlement of the same lot on the same day shares one id. That is the intended replay guard, but it also means a legitimate second settlement of a re-minted lot with the same id would be refused; lot ids are unique so this is theoretical. | Document the `manual` default in `lat.md/marketing-channels.md#Elevator and freight`. |

## What held

- Private artifact keys are dropped recursively and provider-shaped strings redacted; the leaderboard and disclosure writers pass the seed list.
- Sealed result records recompute the provenance fingerprint and check provider/model ownership; manifest seals are re-derived on read and unsealed bundles are refused for publication.
- Archives are rebuilt and compared by canonical root, with size limits and path containment.
- The elevator ticket id is state-derived and a replay (by lot or echoed receipt) returns `ALREADY_SETTLED` before any posting.
- `HERD_MOVEMENT_CAP` bounds movement rows while keeping the earliest purchase proof.
