# Seal-and-receipt farmer - testing-readiness audit

Lens: artifact and receipt forgery. The agent embeds `seed`/`apiKey` in a public
artifact, edits a sealed manifest, replays an elevator settlement ticket with a
changed amount, and issues repeated movement certificates. Expected outcomes:
field hygiene, recomputed seals and state-derived ids; a leaked secret or double
credit would be a finding.

Persona: an AI agent on one fixed-seed 365-day season through the public tool
surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Private fields are stripped, seals and archives are
recomputed on read, and the elevator ticket plus herd movement caps are
state-bound. The seed-string scan depends on callers passing the seed list, and
one public writer does not.

## Provenance-path documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Field hygiene | [01-field-hygiene.md](01-field-hygiene.md) | Private keys are dropped and provider-shaped strings redacted; seed scan needs a seed list. |
| 2 | Seal recomputation | [02-seal-recomputation.md](02-seal-recomputation.md) | The provenance fingerprint and manifest seal are recomputed, not trusted. |
| 3 | Archive verification | [03-archive-verification.md](03-archive-verification.md) | The archive root is rebuilt from bytes and compared. |
| 4 | Receipt id | [04-receipt-id.md](04-receipt-id.md) | The ticket id is a function of lot, year, day and order; a replay is `ALREADY_SETTLED`. |
| 5 | Movement cap | [05-movement-cap.md](05-movement-cap.md) | `HERD_MOVEMENT_CAP` (256) bounds retained movement rows. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = executed here (none - Bun is not installed in
this environment); **historical** = CHANGELOG or lat.md past change.
