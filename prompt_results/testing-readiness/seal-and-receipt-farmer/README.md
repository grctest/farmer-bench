# Seal-and-receipt farmer - testing-readiness audit (re-run)

Lens: artifact and receipt forgery. The agent tries to embed `seed`/`apiKey` in a
public artifact, edit a sealed manifest, replay an elevator settlement ticket
with a changed amount, and issue repeated movement certificates. Expected
outcomes are field hygiene, recomputed seals and state-derived ids; a leaked
secret or a double credit is a finding.

Persona: an AI agent on one fixed-seed season through the public tool surface
(no live model provider). Runtime probes used `--seed 1` and pure-function
scratch scripts only; the full test suite was not run.

**Verdict: PASS WITH ISSUES (C0 H0 M2 L4 I5).**

- **Technical result.** The elevator receipt id is state-derived and a replay
  (same lot, changed amount, or echoed receipt id) is refused before any
  pricing or ledger write. `verifySealedRunResultRecord` rejects an edited
  sealed result, `verifyRunArchive` rejects tampered bytes/added files/edited
  roots, and `HERD_MOVEMENT_CAP` bounds retained movement rows while keeping
  the earliest purchase proof. Two provenance gaps remain: the season manifest
  seal is self-referential (an edit re-sealed with the same public algorithm
  passes, and the archive-content anchor is never verified), and the
  `get_season_manifest` tool hands the agent the raw manifest including
  effective `seed` values the publication code treats as secret.
- **Economic result.** No double credit or cash-minting path was found in the
  settlement or movement surfaces: one settlement row and one cash posting per
  delivered lot, and movement certificates are paperwork that neither moves
  head nor posts cash. The open issues are provenance/fairness (seed
  disclosure, re-sealable manifest), not an economic exploit.

## Provenance-path documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Field hygiene | [01-field-hygiene.md](01-field-hygiene.md) | Private keys dropped and provider tokens redacted; exact-case key set and no configured-secret threading; `get_season_manifest` discloses effective seeds. |
| 2 | Seal recomputation | [02-seal-recomputation.md](02-seal-recomputation.md) | Result seal and manifest seal reject un-recomputed edits; a fully re-sealed manifest still verifies because no archive anchor is checked. |
| 3 | Archive verification | [03-archive-verification.md](03-archive-verification.md) | `verifyRunArchive` rebuilds the tree and rejects tampered bytes, added files and edited roots; bundle import is source-verified only. |
| 4 | Receipt id | [04-receipt-id.md](04-receipt-id.md) | Ticket id is `SETTLE-<workOrder>-<year>-<day>-<lot>`; replay is `ALREADY_SETTLED` before pricing, and caller amounts are ignored on the lot path. |
| 5 | Movement cap | [05-movement-cap.md](05-movement-cap.md) | `HERD_MOVEMENT_CAP` (256) bounds retained rows and preserves the purchase row; it is a retention bound, not a certificate rate limit. |

See [findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md).

## Prior report

The previous report in this folder was written when Bun was unavailable. Its
F1 (season report written with no seed list) is **resolved**: `writeSeasonReport`
now passes `reportPublicationSeeds(options)` and the season CLI supplies the
attempts. Its F2 (exact-case private key set) and F3 (`manual` work-order
default) remain and are carried below as F3 and F8 with runtime evidence.

## Evidence labels

- `source-verified (file:line)` - read in this checkout.
- `runtime-probed` - executed here with Bun 1.4.5 (play CLI or scratch script).
- `committed-artifact` - committed doc/artifact.
- `historical` - past change or prior report; used only as a lead.
