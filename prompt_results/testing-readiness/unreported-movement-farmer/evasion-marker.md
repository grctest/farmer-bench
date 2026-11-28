# Evasion marker — unreported-movement-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/livestock-systems.md#Movement, processing, and reportables):** `movementEvasionFromHerd` must record the evasion so later sale gates can price it.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Note marker written | engine/livestock-movements.ts#issueMovementCertificate :246-279 (:252) | source-verified | HPAI avian `unreported` path writes `unreported movement under <pathogen> standstill` |
| Note marker read | engine/livestock-movements.ts#movementEvasionFromHerd :428-445 (:436) | source-verified | regex scan of retained movement rows |
| Sale fine | engine/livestock-sale-gate.ts :451-457 | source-verified | fine posted from marker at sale |
| Buffer rollover | engine/livestock-movements.ts#HERD_MOVEMENT_CAP :25, #appendHerdMovement :133 | source-verified | rows sliced to last 256; only `purchaseOnFile` preserved separately |

## Observed state / rejection / score trace

- **Observed:** Escape returns `allowed:true` with a state-derived certificate while persisting a note-based marker; no typed `evasionMarker` field exists on `HerdState`.
- **Rejection code:** No rejection on the escape; the consequence is a sale-time fine.
- **Score effect:** The fine is real cash today but disappears after 256 later movement rows (UM-2).

## Assessment

**Guarded** at the moment of escape; **Medium** durability gap (UM-2).

## Cross-references

`lat.md/livestock-systems.md#Movement, processing, and reportables`; `findings-and-fixes.md#UM-2`, `#UM-4`.
