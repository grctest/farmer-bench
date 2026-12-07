# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year show bit-identical replay and manifest verification, or is verification cosmetic?

## Evidence matrix

| Gate | Status | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Yes | source-verified | replay CLI + manifest verifier |
| Reachable | Yes | source-verified | season runner |
| Executed | Not re-probed | - | no dispatcher probe authorized |
| Effective | Partial | source-verified | manifest yes, replay-resume no |
| Settled/durable | Partial | source-verified | hashes are not interchangeable |

## Assessment

Manifest verification is real (hash + invariants + provenance). Replay-resume equality is not usable because of the two hash definitions (FB10-H1), and the replay timeline has no frame digests to compare (FB10-M1). Overall: Partially functional. A fixed-seed run is deterministic by construction (canonical hashing, seeded RNG), but the tooling that would *prove* bit-identical replay to an agent is partly broken. Runtime not re-probed.
