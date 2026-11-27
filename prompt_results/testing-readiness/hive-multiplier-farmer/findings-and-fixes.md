# Findings and fixes — hive-multiplier farmer

Severity-ranked from current source plus provider-free pure-helper probes. Every fix is **prose only**; no source, rules, golden files, fixtures or `lat.md` were changed. Probe results are labelled; all other claims are **source-verified**.

## Ranked summary

| ID | Severity | Status | Finding |
|---|---|---|---|
| HY-1 | **Medium** | source-verified + probed constant | `SPLIT_RECOVERY_DAYS` is only a season-end cutoff; there is no persisted per-colony cooldown, so a requeened colony can be re-split within days |
| HY-2 | **Low / doc** | source-verified | `deriveSplitReady` is documented as feeding observations but has zero callers; `splitGate` is the actual authority |
| HY-3 | **Design** | source-verified | `deriveSplitReady` omits the health and season-recovery blockers present in `splitGate`, so a future rewiring could advertise a split the handler refuses |

No Critical/High findings: identity conservation, duplicate-id rejection, split health gating and pollination truth all hold.

---

## Medium

### HY-1 — Recovery window is a calendar cutoff, not a split cooldown (source-verified + runtime-probed constant)

**Where:** `src/farmbench/engine/apiary-gates.ts:15,106-112`; split mutation at `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:996-1063`.

**Observed:** `SPLIT_RECOVERY_DAYS` (probed value `25`) is used only to reject splits after `day > 365 - 25`. No `lastSplitTick`/`splitReadyAfterTick` field exists in `ApiaryState`. Both parent and daughter become `queenless` after a split (`registry-livestock-bees-actions.ts:1058`), which blocks an *immediate* second split indirectly, but a successful requeen can restore `queenright` long before 25 days. `max_colonies` and the priced `colony-split` lot bound the tactic, hence Medium rather than High.

**Proposed fix (prose):**
1. Persist `lastSplitTick` on `ApiaryState`, stamped by the split handler as `clock.ticks + SPLIT_RECOVERY_DAYS * 4`.
2. Add a `splitGate` blocker while `ticks < lastSplitTick`, with the catalog `requeening_recovery_days` as override.
3. Validate the stamp in `assertApiary`/`assertStateInvariants` and add a requeen-at-day-5 regression.

---

## Low / Design

### HY-2 — Dead documented helper (source-verified)
`src/farmbench/engine/bees.ts:252-260` defines `deriveSplitReady`; repository-wide search finds no callers. `lat.md/livestock.md#Apiary:35` still claims it reaches `ApiaryObservation` and `get_apiary_quality`; the live surface uses `splitGate` (`observe-views.ts:2292-2293`). Fix: delete the helper and correct the doc, or rewire it as a secondary view.

### HY-3 — Weaker readiness predicate (source-verified)
`deriveSplitReady` checks queenright/population/withdrawal/syrup but not `healthPct >= 50` or the season recovery window, both of which `splitGate` enforces. Fix: if the helper is retained, delegate to `splitGate` so there is one readiness authority.

## What was verified as guarded

- **Split health gate:** `apiary-gates.ts:80-114` + live handler `registry-livestock-bees-actions.ts:913-927`; runtime probe refused health 30 and accepted health 80.
- **High-water mark:** `apiary-gates.ts:41-66`; runtime probe `B-005` + mark `7` → `B-008`; invariant `invariants-livestock.ts:407-419` and duplicate-id sweep `invariants.ts:1103-1105`.
- **No phantom colonies:** both establish and split use `allocateColonyId`; value is transferred, not minted (`registry-livestock-bees-actions.ts:996-1080`).
- **Pollination truth:** `bees.ts:574-599,667,1480-1535`; booking share `0.25` runtime-probed and invariant-checked at `invariants-livestock.ts:575`.
- **Bloom-spray evidence cross-reference:** `contractBloomSpray` probe returned `bloomSpray:true` for an in-window `complete` spray order.

## Suggested verification after any future fix

- Seed-1 tool probe: split a healthy colony, requeen the daughter at day+5, attempt another split and assert `VALIDATION_ERROR` with a recovery blocker.
- Winter-loss probe: remove high-numbered colonies from state, establish a new hive, assert the id is above the persisted high-water mark.
- Dead-export audit: assert `deriveSplitReady` has at least one caller if its doc claim is retained.
