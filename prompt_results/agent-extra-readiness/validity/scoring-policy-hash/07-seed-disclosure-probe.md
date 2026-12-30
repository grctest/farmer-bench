# 07 — Seed-disclosure probe: are leaked seeds rejected and blocking?

## Contract

[[lat.md/provenance-integrity.md#Manifest and result sealing]] says `assertPublicArtifactDisclosesNoSeed` scans canonical artifact text for a manifest-derived seed set by value shape (not just field name) and fails closed when no manifest-derived set exists; [[lat.md/validity.md#Publication gates]] gates V12 calls `evaluateDisclosureGate`.

## Runtime evidence (`probe-05-seed-disclosure.seed1.ts`, fixed seed 1)

Scanned a non-seed operator secret (`operator-secret-seed-4f9c2a`, commitment `371ab8d9...`):

| Artifact | Result |
|---|---|
| clean public artifact (commitment + note) | accepted |
| seed under the `seed` key | threw `public artifact contains private artifact fields` |
| seed under an unknown key | threw `public artifact discloses 1 operator seed(s)` |
| seed inside free text | threw `public artifact discloses 1 operator seed(s)` |
| empty seed set (`[]`) | **accepted** (no seeds to match) |
| short seed `"1"` against `{attempt: 1}` | threw `public artifact discloses 1 operator seed(s)` (value collision) |

Blocking gate:

- `evaluateDisclosureGate` with a leaked artifact throws `public artifact discloses 1 operator seed(s)`.
- `evaluateValidityGates` with that disclosure evidence returns `V12` with `pass: false` and evidence `disclosure probe threw: public artifact discloses 1 operator seed(s); profileParity=profile missing`.
- A clean artifact passes `evaluateDisclosureGate` (`cleanPasses=true`, `seedAbsent=true`).

## What works

- Value-shape scanning catches a seed under an unknown key and inside free text.
- The seed-disclosure failure surfaces as a **blocking V12 gate failure** (not just a thrown error) when evidence is supplied through `evaluateValidityGates`.
- `writeLeaderboard` derives the seed set from the season manifest and fails closed when the manifest is missing (`committedPublicationSeeds` throws `public artifact seed check requires a season manifest to derive seeds`).

## Gaps

1. `assertPublicArtifactDisclosesNoSeed(artifact, [])` returns silently. The fail-closed manifest lookup lives in `writeLeaderboard`, not in the assertion itself. A caller that passes an empty derived set bypasses the scan.
2. Short operator seeds (e.g. `"1"`) match arbitrary numeric text, so the assertion is over-broad for low-entropy seeds. It does not leak, but it can reject benign artifacts. A `--seed 1` season with a base-seed exemption (`publicationSecretSeeds` filters out base seeds) avoids most of this in the leaderboard path.

## Fixes

- Make `assertPublicArtifactDisclosesNoSeed` reject an empty `seeds` array unless an explicit `allowEmptySeedSet: true` is passed (or require a non-empty derived set at the call site).
- Document the low-entropy seed caveat; consider matching only quoted/structured values for short seeds.

