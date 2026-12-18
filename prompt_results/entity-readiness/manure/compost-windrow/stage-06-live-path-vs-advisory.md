# Stage 6 — Live path versus advisory

**Verdict: Partial.** `buildCompostPile`, `turnCompost` and `applyFinishedCompost` are real, live handlers with engine mutations and a live Night caller; the finished mass reaches `soil-amendments.ts#applySoilAmendment`. The documented-but-uncalled concern is limited: the helpers here all have live callers. The defect is economic — turn labour is recorded, not paid, until cure (and double-counted with the owner-hour gate). All evidence `source-verified`; no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| `buildCompostPile` has a live tool caller | `tools/registry/manure-storage.ts:302-327` → `manure-storage.ts#buildCompostPile` | source-verified |
| `turnCompost` has a live tool caller | `tools/registry/manure-storage.ts:328-343` → `manure-storage.ts#turnCompost` | source-verified |
| `applyFinishedCompost` delegates to `applySoilAmendment` | `manure-storage.ts#applyFinishedCompost:1006` → `soil-amendments.ts#applySoilAmendment` | source-verified |
| Cure is a live Night caller, not an exported-only helper | `manure-storage.ts#advanceManureStorageNight:626-677`; `finance-system.ts:186` | source-verified |
| `manureStorageSafe`/`manureReconciliation` guardrails have live callers | `manure-storage.ts:1200`, `:568`; `observe.ts` status reads | source-verified |
| Turn labour re-exported only? No — recorded, posted only at cure | `manure-storage.ts#turnCompost:961-965`, `#advanceManureStorageNight:657-668` | source-verified (CW-01) |

## Complete trace

- **Public tool/action + exact schema:** `manage_manure actions pile/turn/apply` and `status` (`tools/registry/manure-storage.ts:36-176`). All three live actions are reachable in M/A/E phases.
- **Registration and availability predicate:** single `manage_manure` registry entry, no placeholder/shadow, no duplicate name (`registry.ts:844-917`); provider schema exported from the same definition (`:1157+`); dispatch normalizes and validates handler args before invoke (`runner/dispatcher.ts:1346-1381`).
- **Handler:** tool layer gates `pile` and `turn` with `manureOwnerHourGate` and charges `workedHoursToday` via `chargeManureOwnerHours` (`:76-117`); `apply` has no such gate (CW-06).
- **Engine mutation:** `buildCompostPile` draws feedstock and appends a windrow; `turnCompost` increments `turnCount` and accumulates `labourHours` but returns `costCents: 0`; cure labour is posted in `advanceManureStorageNight` at `COMPOST_CURE_DAYS`; `applyFinishedCompost` consumes the windrow and delegates to `applySoilAmendment` (stage 3). `manureStorageSafe` and `manureReconciliation` are live in alerts and Night fill respectively (guardrail note in the prompt, confirmed).
- **Scheduler/Night caller:** cure runs in the finance Night system (`finance-system.ts:186`); recorded violations settle through `inspectionLotteryNight` (`:175`).
- **Persisted state and invariants:** windrow record, ledger entries, amendment record; invariants re-check each tick (`tick.ts:109-118`).
- **Observation/alert:** `manage_manure status`, `observation.manureReadiness`, `manureAlerts` all read persisted windrow state (`manure-storage.ts:210-259`, `observe.ts:3902-3924`, `observe-views.ts:5062`).
- **Ledger/NAV settlement:** registered facility cost and overflow at `storage`/`fines`/`cash`; haul freight/revenue; amendment `fertilizer`/`cash`; cure wages `labor`/`cash` only once cured (CW-01). Windrow assets/liabilities absent from NAV (CW-05).
- **Exact source symbol:** `tools/registry/manure-storage.ts#manureStorageToolEntries`; `manure-storage.ts#buildCompostPile`, `#turnCompost`, `#applyFinishedCompost`, `#advanceManureStorageNight`; `soil-amendments.ts#applySoilAmendment`.
- **Findings:** CW-01 (Med), CW-06 (Low). No merely-advisory/commented-out windrow helper found.
