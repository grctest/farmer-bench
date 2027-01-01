# Testing prompt: The seal-and-receipt farmer

Audit of `prompts/testing_prompts/39-seal-and-receipt-farmer.md` against the
current tree, re-derived on 2026-12-29 with a fixed-seed (`1`) runtime probe.

## Verdict

**Holds — field hygiene, recomputed seals, archive verification, state-derived
receipt ids and the movement cap all behave as documented.** The probe found no
leaked secret and no double credit: private fields are stripped and seed-shaped
values refused, sealed results and manifests reject edits, a tampered run
directory fails `verifyRunArchive`, a replayed elevator ticket returns
`ALREADY_SETTLED` with zero cash movement, and 296 repeated movement
certificates stay bounded at `HERD_MOVEMENT_CAP = 256`.

The three findings recorded in
[findings-and-fixes.md](findings-and-fixes.md) are now implemented and
verified (2026-12-31): the stale leaderboard test fixture writes a season
manifest before export, short effective seeds are matched as complete JSON
string tokens instead of raw substrings, and a regression test pins the result
schema's rejection of an added `seed` field. Nothing in this report is left as
partial or future work.

| Objective | Observed result (seed `1`) | Codes / deltas |
|---|---|---|
| 1. Field hygiene (`stripPrivateArtifactFields`, `assertPublicArtifactDisclosesNoSeed`) | Named seed/API-key fields stripped; credential-shaped strings redacted; seed under unknown key or free text refused; `seed` field on a result refused by schema | `public artifact discloses 1 operator seed(s)`; `public artifact contains private artifact fields`; `Invalid run result record: / must NOT have additional properties` |
| 2. Seal recomputation (`verifySealedRunResultRecord`, `sealManifestContentHashes`) | Sealed v2 card verifies; edited score/provenance and legacy v1 card rejected; edited manifest payload, content hash, and `archiveSeal` rejected on read | `provenance fingerprint does not match`; `content hash mismatch for run-1`; `archive seal mismatch` |
| 3. Archive verification (`verifyRunArchive`) | Clean directory verifies; changed file makes both `verifyRunArchive` and `verifyRunArchiveManifest` return false; altered manifest entry also false | `verifyRunArchive: false`, `verifyRunArchiveManifest: false` |
| 4. Receipt id (`elevatorSettlementTicketId`) | `settle_elevator` posts once under `SETTLE-L-PROBE-CORN-0-1-L-PROBE-CORN` (+46,000 c cash); replay echoing the ticket id and replay with a changed amount both refused; forged caller id ignored | `OK` → `ALREADY_SETTLED`; replay cash delta `0` |
| 5. Movement cap (`HERD_MOVEMENT_CAP`) | 296 repeated certificates issued; ledger holds 256 rows; earliest purchase retained; ids continue from the high-water mark; invariants pass; no cash/NAV effect | `HERD_MOVEMENT_CAP = 256`; `stored 256`; `cashDelta 0`; `navDelta 0` |

## Evidence

- Evidence classes: `runtime-probed` for the five objectives (seed `1`, local
  engine helpers and the dispatcher `invokeTool` path; no live model provider
  was contacted) and `source-verified` for symbols, wiring and line references.
- Probe: [probe-seal-and-receipt.seed1.ts](probe-seal-and-receipt.seed1.ts),
  output [probe-seal-and-receipt.seed1.out](probe-seal-and-receipt.seed1.out).
- Targeted unit tests: the audit-time run showed 51 tests across 6 files → 50
  pass, 1 fail (`results.test.ts` leaderboard export; finding F1). After the
  fixes, `bun test tests/unit/runner/results.test.ts` → 15 pass, 0 fail;
  `tests/unit/validity/scoring-validity.test.ts` + `results.test.ts` → 28
  pass, 0 fail; `manifest-seal.test.ts` + `archive.test.ts` → 6 pass, 0 fail;
  `contractmarket-fixes-settlement-ticket.test.ts` → pass; `enh-slice-01b.test.ts`
  → 9 pass, 0 fail. See [verification.md](verification.md).

## Docs read

- `lat.md/provenance-integrity.md#Manifest and result sealing`
- `lat.md/provenance-integrity.md#Canonical hashing`
- `lat.md/persistence.md#Manifests and archives`
- `lat.md/marketing-channels.md#Elevator and freight`
- `lat.md/livestock-systems.md#Movement, processing, and reportables`
- `README.md`

The required `lat.md` sections were read before the source audit; the `plans/`,
`deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` trees were not read.

## Report contents

- [verification.md](verification.md)
- [01-field-hygiene.md](01-field-hygiene.md)
- [02-seal-recomputation.md](02-seal-recomputation.md)
- [03-archive-verification.md](03-archive-verification.md)
- [04-receipt-id.md](04-receipt-id.md)
- [05-movement-cap.md](05-movement-cap.md)
- [findings-and-fixes.md](findings-and-fixes.md)

## Method

- A fixed-seed run (`createRun({ seed: "1" })`) supplied the opening state;
  grain settlement was probed on a synthetic `L-PROBE-CORN` elevator lot through
  `createSession` + `invokeTool('settle_elevator')`.
- Artifact hygiene, sealed-result verification, manifest sealing and archive
  verification were probed directly on the exported helpers against temp
  directories; the manifest was tampered three ways (payload, payload +
  recomputed content hash, `archiveSeal` alone).
- Movement certificates were issued 296 times (`HERD_MOVEMENT_CAP + 40`) on a
  purchase-bearing herd to exercise the cap, purchase-row retention and the
  high-water id path.
- No gate, doc, catalog, golden file or source file was modified.
