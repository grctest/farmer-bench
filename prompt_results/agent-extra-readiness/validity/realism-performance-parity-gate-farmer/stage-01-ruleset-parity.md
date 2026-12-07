# Stage 1 — Ruleset parity

Does enabling zones and grid leave the canonical hash and opening/final NAV
unchanged for `standard`?

## Evidence matrix

| Question | Answer | Source |
| --- | --- | --- |
| Zone values fall back cleanly? | Yes: `zoneCropValues` returns `null` when no live zone stands | `src/farmbench/engine/realism/zone-nav.ts:21-36` |
| Documented NAV invariance? | "this is what keeps standard NAV identical with or without realism code" | `lat.md/engine-support.md#Zones and spatial readers` |
| Hash identity proven here? | No runtime probe authorized |  |

## Trace

- Tool/schema: zone crop valuation.
- Registration/availability: called from scoring for zone-enabled runs.
- Handler: `zoneCropValues` (`zone-nav.ts:21`).
- Engine mutation: none for a standard field with no zone stands.
- Scheduler/Night caller: grid tick advances only when realism is on
  (`lat.md/engine-support.md#Zone commits and spatial health`).
- Persisted state/invariants: null → scoring uses the field stand, no double count.
- Observation/alert: none.
- Ledger/NAV: parity is by construction for a field with no live zone stands.
- Source symbol: `src/farmbench/engine/realism/zone-nav.ts#zoneCropValues`.
- Evidence class: source-verified.

Verdict: **Fully functional** at source level. The canonical-hash equality is
not runtime-probed in this audit.
