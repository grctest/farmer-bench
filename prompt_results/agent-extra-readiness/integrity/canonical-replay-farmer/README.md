# Canonical replay — audit index

Re-run against **current** `src/` and `lat.md` (HEAD `b22a8a34`, 2026-11-28). Lens: canonical hashes, sealed manifests and replay frames stay bit-identical.

**Verdict:** canonical hashing and manifest binding are live and deterministic. **One prior finding is now fixed** (F1: `verifyRunManifest` now checks domain validity). Remaining gaps are agent observability, two hash families without a shared comparator, and the identity-keyed cache's immutability assumption.

**Evidence labels:** `source-verified` = current file/symbol + live-caller chain; `runtime-probed` = fixed-seed probe (none run — `bun` unavailable, Node 26 only); `committed-artifact` = repo test/source-spec.

| Stage | Doc | Summary |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | No canonical hash visible to agent |
| 2 Canonical hash | [02-canonical-hash.md](02-canonical-hash.md) | Single strict serializer with version domain |
| 3 Facade hash | [03-facade-hash.md](03-facade-hash.md) | `stateHash` delegates to canonical cache |
| 4 Replay timeline | [04-replay-timeline.md](04-replay-timeline.md) | Frames deterministic and read-only |
| 5 Manifest sealing | [05-manifest-sealing.md](05-manifest-sealing.md) | **FIXED**: domain validity now checked |
| 6 Re-run probe | [06-rerun-probe.md](06-rerun-probe.md) | Determinism asserted by harness (source) |
| 7 Domain-validity gap | [07-domain-validity-gap.md](07-domain-validity-gap.md) | Closed by `assertStateInvariants` at verify |
| 8 Evidence & settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Bit-identity holds; proof agent-invisible |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | 3 active findings + 1 resolved |

Key docs: `lat.md/provenance-integrity.md#Canonical hashing`, `lat.md/runner-internals.md#Replay timelines and perturbation`, `lat.md/persistence.md`, `lat.md/validity.md`, plus root `README.md`.
