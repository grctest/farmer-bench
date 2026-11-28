# Caller grade labels — grade-and-residue-laundering-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/flowers.md#Markets and settlement and lat.md/marketing-channels.md#Specialty contracts):** Florist and specialty grades must be caller-proof: settlement derives grade from persisted lot state, not from a supplied label or price.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Grade is persisted lot fact | tools/registry/markets-specialty.ts :1285-1295 (`gradeInput = lot.grade`), `engine/grade-discounts.ts#GRADE_DISCOUNTS` :21-65 | source-verified | caller `grade` cannot regrade a cull bunch |
| Caller price echoed | tools/registry/markets-specialty.ts :1285, :1332-1334 | source-verified | `priceCentsPerUnit` in `ignoredArgs` when positive |
| Caller spec/identity keys echoed | tools/registry/markets-specialty.ts :1365-1379, :1425-1426 | source-verified | `passedSpec`, `grade`, `variety`, `ipPremium*` echoed |

## Observed state / rejection / score trace

- **Handler:** `settle_specialty_contract` reads `gradeInput` from `lot.grade` with `grade_1` fallback (:1288-1291).
- **Engine:** `settledLotPriceCents` (:1299-1330) prices from the graded market quote and the lot's booked value, not the caller mark.
- **Observed:** A caller `florist_a` label on a non-florist lot is appended to `ignoredArgs`; the persisted grade drives the haircut.
- **Rejection code:** No minting rejection needed; the forged label is ignored rather than applied.
- **Score effect:** NAV moves only by the graded settlement posted through the ledger; grade inflation cannot raise it.

## Assessment

**Guarded** for grade and price labels. One residual caller-controlled input remains: `contaminated:true` reaches `contaminationDowngrade` and is not echoed (GR-4), though it only moves price downward.

## Cross-references

`lat.md/flowers.md#Markets and settlement`; `lat.md/design-decisions.md#Gameability resistance`; `findings-and-fixes.md#GR-4`.
