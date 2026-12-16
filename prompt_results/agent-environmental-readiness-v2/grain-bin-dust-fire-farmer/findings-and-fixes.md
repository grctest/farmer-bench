# Findings and fixes — grain-bin dust fire

Verdict **READY-WITH-GAPS**: the hazard score, hard entry gate, ledger loss and sample-grade path are live; ignition and the oxygen probe are not.

## F1 [Medium] Dust-fire loss needs an agent to enter a risky bin

- **Where:** `src/farmbench/engine/bin-entry.ts#recordBinEntry` (only caller is the entry path inside the same module); no Night event.
- **Why:** a hot bin can never ignite on its own, so the "fire" stage is a self-inflicted hazard rather than an environmental one; the prompt notes it.
- **Fix:** add a seeded Night ignition for high-risk bins that calls the same loss path.
- **Evidence:** source-verified (no external caller) + committed-artifact (prompt note).

## F2 [Medium] Oxygen probe has no writer

- **Where:** `src/farmbench/engine/bin-entry.ts#resolveBinEntrySafety` reads `persisted?.oxygenPct` with a safe default of `BIN_ENTRY_SAFE_OXYGEN_PCT` (21).
- **Why:** with no persisted reading the oxygen check can never block; the gate is effectively harness/observer-only.
- **Fix:** add a probe-reading action/sensor writer and refuse entry when the reading is absent.
- **Evidence:** committed-artifact (prompt note) + source-verified default.

## F3 [Medium] No paired bin-safety lens

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`.
- **Fix:** add `grain_aerated`/`grain_unaerated` with a damp opening lot and a NAV metric, then regenerate the reference artifact.
- **Evidence:** source-verified (registry) + committed-artifact (baseline).

## F4 [Low] Dust-fire loss is flat above the threshold

- **Where:** `BIN_DUST_FIRE_LOSS_SHARE` (0.1) in `bin-entry.ts`.
- **Fix:** scale by how far the risk index exceeds 60.
- **Evidence:** source-verified.

## F5 [Low] No pre-entry dust-fire readout

- **Where:** storage/bin-safety tool entries.
- **Fix:** publish `binDustFireRisk` per bin with enabling tools before entry.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `binDustFireRisk` is state-derived (mycotoxin index × humidity factor).
- **source-verified** `binEntryAllowed` requires O2, no crust, harness and observer, and caller attestations are ignored.
- **source-verified** entries are recorded with reasons in a bounded list.
- **source-verified** above the threshold the loss is ledger-posted, reduces quantity/value and stamps smoke damage.
- **source-verified** wet-bin spoilage runs on the Night pass and sample grade flows to every outlet.
