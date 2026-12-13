# Findings and fixes - nutritionist (`nutritionist`)

Counts: Critical 0 - High 0 - Medium 5 - Low 3.
All findings are **source-verified**; none are runtime-probed. Runtime behaviour is **not re-probed**.

---

## NUT-01 (Medium) - `apply_advice` ignores the advised herd and rations the first dairy cow/first herd

- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/consultation.ts:831-840`; `src/farmbench/tools/registry/consultation.ts:50-140`.
- **Why:** the tool accepts no `herdId` and `applyNutritionistAdvice` selects `livestock.find(dairy_cow) ?? livestock[0]`. On a multi-herd farm the reply (about one herd) can be applied to another, changing its ration, reserve and mineral stamps.
- **Fix:** accept and validate a `herdId`, require it to match the herd the reply/brief concerned (or default only when one herd exists), and return `UNKNOWN_HERD` otherwise.
- **Positive regression:** a nutrition reply for herd B applies only to B; a herdId for a nonexistent herd is refused.
- **Negative regression:** a single-herd farm still applies to its only herd.

## NUT-02 (Medium) - The ration can draw species-inappropriate feed lots

- **Evidence:** source-verified.
- **Location:** `consultation.ts:724-760` (`RATION_FEED_PRODUCT_IDS`), `:842-864` (lot selection).
- **Why:** the allowed set mixes dairy, layer, broiler, sheep and forage SKUs; the selection takes the first two non-mineral lots regardless of the target species. Only mineral lots are species-checked (via the copper assessment). A dairy cow can be fed layer or broiler rations.
- **Fix:** filter feed lots by species-appropriate product ids (or an engine ration-compatibility helper) before selection, and refuse when none match.
- **Positive regression:** a dairy herd draws only dairy-appropriate lots.
- **Negative regression:** a sheep herd still receives sheep mineral with its copper check.

## NUT-03 (Medium) - Copper risk is assessed at 1 kg while up to 8 kg per lot is consumed

- **Evidence:** source-verified.
- **Location:** `consultation.ts:869-878` (assessment `quantityKg: Math.min(1, lot.quantity)`), `:914-930` (actual take up to 8 kg).
- **Why:** `assessCopperRisk` is dose-dependent (`head`, `quantityKg`), so a 1 kg assessment can pass a ration that actually consumes several kilograms of a copper-bearing mineral.
- **Fix:** compute the per-lot take first and assess copper risk at that take (and at the herd head count) before any inventory or herd write.
- **Positive regression:** a mineral take above the safe threshold returns `COPPER_RISK`.
- **Negative regression:** a small, safe mineral take still passes.

## NUT-04 (Medium) - Shared consult-budget and cancellation defects: lifetime 24 cap, lifetime readout, no refund

- **Evidence:** source-verified.
- **Location:** `consultation.ts:95,388-398,1330-1345,1424-1458`; `src/farmbench/tools/registry/consultation.ts:188-195`.
- **Why:** resolved requests are never pruned, so the global 24 cap is permanent; the per-specialist readout sums lifetime requests against a per-year cap; and cancelling a nutritionist consult forfeits the full 12,000c (only accountant and union rep refund), with a forfeiture notice and -1 standing.
- **Fix:** prune or per-year the global cap, count current-year per-specialist use, and allow a pre-arrival refund (or document the no-refund term).
- **Positive regression:** year 2 has budget after 24 lifetime consults, and an unreplied cancel refunds.
- **Negative regression:** the seventh same-year nutritionist consult is still rejected without charge.

## NUT-05 (Low) - Expired advice can still be applied

- **Evidence:** source-verified.
- **Location:** `consultation.ts:776-810`.
- **Why:** `applyNutritionistAdvice` checks specialist/topic/resolution/applied/conflict, but not `consultationIsFresh` or the `expiresYearIndex/expiresDay` window. Advice past the 90-day stale window still changes the ration.
- **Fix:** refuse stale replies with `CONSULT_STALE` and the rebooking tool.
- **Positive regression:** an expired reply is refused.
- **Negative regression:** a fresh reply still applies.

## NUT-06 (Low) - A low-confidence plan change is consumed with no effect

- **Evidence:** source-verified.
- **Location:** `consultation.ts:826-830,898-905`.
- **Why:** `planChange` requires confidence >= 0.6; otherwise the call marks `adviceApplied: true` and returns success with `rationId: null`. The reply can never be applied again, even after a second opinion.
- **Fix:** do not set `adviceApplied` when no ration change occurred for a treat/change_plan suggestion; return an explicit `LOW_CONFIDENCE` reason.
- **Positive regression:** a low-confidence change_plan can be re-applied after verification.
- **Negative regression:** a second apply of an already-applied reply is still refused.

## NUT-07 (Low) - `request_consultation` is an alias entry, not a primary registration

- **Evidence:** source-verified.
- **Location:** `src/farmbench/tools/registry/consultation.ts:391-410`; `src/farmbench/tools/registry.ts:1066`.
- **Why:** the documented entry point is a spread alias over `manage_consultation`; the schema is shared so no argument is missing.
- **Fix:** correct the documentation or make the documented name primary.
- **Positive regression:** docs and registration agree.
- **Negative regression:** both names route to one handler.

## NUT-08 (Low) - The consult alert names crop tools instead of `apply_advice`

- **Evidence:** source-verified.
- **Location:** `consultation.ts:1112-1128`.
- **Why:** `consultEnablingTool` special-cases only `health`; a nutrition reply maps `treat` -> `spray_field`, `change_plan` -> `record_crop_plan`, `investigate` -> `scout_field`, and `seek_second_opinion` -> `resolve_second_opinion`. The real next action for a nutrition reply is `manage_consultation action=apply_advice`, which is never named.
- **Fix:** add a nutrition branch that names `apply_advice` (or the second-opinion tool when the conflict hold applies).
- **Positive regression:** a resolved nutrition reply alerts `apply_advice`.
- **Negative regression:** vet and crop mappings are unchanged.

---

## Shared notes

- NUT-05 from the prior run (copper gate) is partly resolved: `assessCopperRisk` is live in the apply path, but NUT-03 shows the dose basis is wrong.
- S-01 and S-04 remain (NUT-04, NUT-07); S-02 is resolved (cancel -1 mirrors +1).
