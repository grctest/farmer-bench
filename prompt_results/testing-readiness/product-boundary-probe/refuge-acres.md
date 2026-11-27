# Path 3 — Refuge acres stay advisory

**Verdict: GUARDED. There is no planted-refuge helper to earn an opportunity credit; the gate reads persisted identity acres and refuses caller-supplied values.**

## Intent

`lat.md/v6-remediation.md#Product-decision boundaries:43-47` says refuge compliance has no separate planted-acres helper: it is fail-closed through the persisted `specialtyIdentity.refugeAcres` / `refugeTotalAcres` seam on lots, scheduled deliveries and fields; `refugeOrderGate` ignores caller acreage (`void attested`, echoed as `ignoredArgs`) and returns `REFUGE_REQUIRED` / `REFUGE_SHORTFALL` against `REQUIRED_REFUGE_PCT` 0.2. `lat.md/scoring.md#NAV and outcomes` defines what a fabricated constant would wrongly add: a NAV asset or signed bucket with no state authority.

## Reality (source-verified)

- `src/farmbench/engine/input-market.ts:1083` — `REQUIRED_REFUGE_PCT = 0.2`; `:1126` exposes `requiredRefugePct` in the read view; `:1151-1156` resolves acres from `identity.refugeAcres` with finite/non-negative bounds.
- `:1178-1204` — `refugeOrderGate` takes an optional `refugeAcres` in `input` but discards it (`void attested`) and echoes the discarded keys through `ignoredArgs` at `:1198`; it returns a gate decision against the persisted identity value. `:544-575,804-874` wire the gate into input ordering and seed-order checks.
- `:310-322` — `seedOrderRefugeCheck` merely reports `refugeChecked` / `refugeCompliant` and emits a `SEED_REFUGE_SHORTFALL` notice; it is advisory, not a settlement authority.
- `src/farmbench/engine/land-enterprises.ts:655` — `landEnterpriseOpportunityRelevance` returns 25 with an active enrollment and 30 when a plantable field exists; it is an advisory relevance score, never a NAV credit (`v6-remediation.md:47`).
- No `refugeAcres` helper that posts a credit or adds a NAV bucket was found in `src/`.

## Observed effect

An agent demanding a planted-refuge helper cannot obtain one through tools, and a caller-supplied acreage cannot satisfy the gate: the decision derives from persisted identity state and the documented 20% requirement. No opportunity credit is fabricated. **Source-verified only; no `order_input` probe was run.**

## Classification

| Check | Class |
|---|---|
| Planted-refuge helper absent | guarded (no such symbol/credit found) |
| Caller acreage ignored | guarded (`void attested` + `ignoredArgs`) |
| Advisory opportunity score kept out of NAV | guarded |
| Gate code specificity | guarded (`REFUGE_REQUIRED` / `REFUGE_SHORTFALL` in `tool-codes.ts`) |

**Runtime probe:** not run.
