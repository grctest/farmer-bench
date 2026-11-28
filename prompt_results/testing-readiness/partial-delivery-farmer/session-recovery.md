# Session recovery — partial-delivery-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/error-model.md#Validation boundaries):** After a rejection the session must remain usable with no half-applied mutation.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Boundary validation | runner/dispatcher.ts#invokeToolCore :1206-1231 | source-verified | shape then schema; structured `VALIDATION_ERROR` |
| Non-destructive returns | engine/livestock-value.ts:133-135; buyer-standing.ts:129-133 | source-verified | rejections return the input state object |
| Invariants | engine/state/invariants.ts#assertStateInvariants :106; ledger.ts#assertLedgerBalanced | source-verified | guards run at tick/state boundaries |

## Observed state / rejection / score trace

- **Rejection codes:** `VALIDATION_ERROR`, standing-block codes, `ANIMAL_NOT_FOUND` — all typed and retryable.
- **Observed:** No half-applied mutation survives a refused split delivery; idempotency cache stores the rejection envelope.
- **Score effect:** A rejected call does not change cash, inventory or standing.

## Assessment

**Guarded.** Boundary rejections are non-destructive and retryable in current source.

## Cross-references

`lat.md/error-model.md#Validation boundaries`; `findings-and-fixes.md#Verified as guarded`.
