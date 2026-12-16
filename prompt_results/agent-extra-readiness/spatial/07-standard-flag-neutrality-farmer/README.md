# Standard-flag-neutrality farmer — agent-readiness audit

Lens: explicit standard flags do not change `stateHash` or enable realism-only physics. Persona:
an AI agent running the same seeded farm with implicit defaults and with an explicit spatial
selection equal to the defaults, comparing hash, system order and NAV (no live model provider).

**Verdict: READY-WITH-GAPS.** An explicit override equal to `SPATIAL_DEFAULTS` resolves to the
identical config, so the hash is neutral; `cellM` is honored. But `zonesEnabled`/`gridEnabled`
are persisted and hashed without ever gating the grid or zone physics, and the `livestockDetail`
selection is accepted and ignored.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Resolved config is in state; no tool passes overrides. |
| 2 | Ruleset parsing | [02-ruleset-parsing.md](02-ruleset-parsing.md) | `realism_v1` always stamped. |
| 3 | Spatial resolution | [03-spatial-resolution.md](03-spatial-resolution.md) | Explicit defaults resolve identically. |
| 4 | Hash neutrality | [04-hash-neutrality.md](04-hash-neutrality.md) | Equal config → equal state → equal hash. |
| 5 | Physics gating | [05-physics-gating.md](05-physics-gating.md) | `gridEnabled:false` is hash-affecting, physics-inert. |
| 6 | System order | [06-system-order.md](06-system-order.md) | No flag adds or drops a system. |
| 7 | NAV comparability | [07-nav-comparability.md](07-nav-comparability.md) | Equal NAV can hide hash drift via config. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Invariants validate flags; no neutrality test. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
