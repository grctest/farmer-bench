# Buyer switching — withdrawal-subset-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/compliance-trade.md#Food safety):** Changing buyer or channel must not reset a withdrawal or residue obligation.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Treatments untouched | tools/livestock/registry-livestock.ts#sellLivestock :2248-2252; animal-care.ts :1110-1114 | source-verified | no handler writes `herd.treatments` on a buyer switch |
| Gate reads persisted herd | engine/livestock-sale-gate.ts#livestockSaleGate :274-... | source-verified | gate receives the herd object, not buyer-derived state |

## Observed state / rejection / score trace

- **Observed:** Buyer/channel is used for standing and pricing only; withdrawal state stays on the herd.
- **Rejection code:** Same `WITHDRAWAL_BLOCKED` regardless of buyer.
- **Score effect:** No residue obligation is cleared by a switch.

## Assessment

**Guarded.** Buyer switching does not touch persisted treatment state.

## Cross-references

`lat.md/compliance-trade.md#Food safety`; `findings-and-fixes.md#Verified as guarded`.
