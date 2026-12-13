# Findings and fixes - crop consultant / agronomist (`agronomist`)

Counts: Critical 0 - High 0 - Medium 3 - Low 5.
All findings are **source-verified**; none are runtime-probed. Runtime behaviour is **not re-probed**.

---

## AGR-01 (Medium) - The global 24-consult cap is lifetime, and the readout counts lifetime use against a per-year cap

- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/consultation.ts:95,388-398`; `src/farmbench/tools/registry/consultation.ts:188-195`; `consultation.ts:1330-1340`.
- **Why:** resolved requests are never pruned and only unreplied ones can be cancelled, so 24 lifetime requests permanently exhaust the tool. The per-specialist cap is per year, and the status/alert counter sums lifetime requests, so year 2 can display 6/6 while a booking would succeed.
- **Fix:** prune expired/resolved records or make the global cap per-year; count per-specialist usage for the current year and label it.
- **Positive regression:** after 24 lifetime consults a new-year request is accepted (or old records are pruned); six year-1 agronomist consults show 0/6 in year 2.
- **Negative regression:** the seventh agronomist consult in one year is rejected without a charge.

## AGR-02 (Medium) - Cancelling an agronomist consult always forfeits the fee

- **Evidence:** source-verified.
- **Location:** `consultation.ts:1424-1458`.
- **Why:** only accountant and union-rep consults are refundable; an agronomist cancel posts the 15,000c to `losses`, emits a forfeiture notice and reverses the +1 standing. There is no recovery for a consult booked on the wrong field or after the pest window closed.
- **Fix:** allow a refund before arrival (as for the accountant), or document the no-refund term in the tool description.
- **Positive regression:** cancelling an unreplied agronomist consult returns the fee.
- **Negative regression:** cancelling a resolved consult is still refused.

## AGR-03 (Medium) - The declared conflict does not always force verification, and the hold covers only spraying

- **Evidence:** source-verified.
- **Location:** `consultation.ts:628-633`; `src/farmbench/tools/registry/field-work-resistance.ts:221-263`.
- **Why:** a conflicted reply is converted to `seek_second_opinion` only when the suggestion is `treat` or `change_plan`. `investigate`/`no_action` keep their labels, and the conflict-verification hold is applied only by `spray_field`. `record_crop_plan` (the `change_plan` enabling tool) has no conflict hold. The prompt expects a conflict to drive verification.
- **Fix:** for conflicted specialists, force `seek_second_opinion` for every actionable suggestion (or attach the hold to every downstream action, including plan changes), keeping the disclosure.
- **Positive regression:** a conflicted agronomist reply is never actionable without a cleared second opinion, for spray and plan alike.
- **Negative regression:** non-conflicted replies and `no_action` are unchanged, and no extra fee is charged.

## AGR-04 (Low) - The same expert has a 3-day specialist lag but a 1-day information-source lag

- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/info-network.ts:75-84`; `consultation.ts:44-51`.
- **Why:** both surfaces describe the crop consultant, but `crop_consultant.lagDays = 1` while `SPECIALISTS.agronomist.lagDays = 3`. An agent comparing them sees two latencies for one expert.
- **Fix:** derive both from one published profile, or document that the information read and the paid consult are different products with different latency.
- **Positive regression:** docs and status agree on one lag per product.
- **Negative regression:** the paid consult still waits its full lag before resolving.

## AGR-05 (Low) - The conflict-verification hold can be cleared for free by a legacy seeded opinion

- **Evidence:** source-verified.
- **Location:** `consultation.ts:1029,1072-1090`; `src/farmbench/engine/info-network.ts:65-74`.
- **Why:** `resolve_second_opinion` without a second consultation id draws from the free `extension_bulletin` source (accuracy 0.78, bias 0.02), whose confidence is essentially always >= 0.6, so `cleared` is almost certain at zero cost. The hold therefore rarely requires a second paid specialist.
- **Fix:** require a second persisted paid reply to clear a conflict hold, or disclose that a free extension opinion suffices.
- **Positive regression:** clearing a conflict hold consumes a real second opinion (or is documented as free).
- **Negative regression:** a low-confidence extension draw does not clear the hold.

## AGR-06 (Low) - The treat alert names `spray_field` even when the conflict hold will refuse it

- **Evidence:** source-verified.
- **Location:** `consultation.ts:1112-1128`; `field-work-resistance.ts:240-263`.
- **Why:** `consultEnablingTool` maps `treat` to `spray_field`, but a conflicted fresh agronomist treat reply blocks spraying and returns `enablingTool: manage_consultation action=resolve_second_opinion`. The agent is pointed at a tool that will refuse.
- **Fix:** when the latest agronomist advice is conflicted and unclear, surface the second-opinion tool (or both, with the hold reason).
- **Positive regression:** the alert and the spray refusal name the same next tool.
- **Negative regression:** an unconflicted treat still names `spray_field`.

## AGR-07 (Low) - `request_consultation` is an alias entry, not a primary registration

- **Evidence:** source-verified.
- **Location:** `src/farmbench/tools/registry/consultation.ts:391-410`; `src/farmbench/tools/registry.ts:1066`.
- **Why:** the prompt expects `consultationToolEntries` to expose `request_consultation`; it is a spread alias over `manage_consultation` in `consultationAliasToolEntries`. The schema is shared, so no argument is missing.
- **Fix:** correct the documentation or make the documented name primary.
- **Positive regression:** docs and registration agree.
- **Negative regression:** both names route to the same handler.

## AGR-08 (Low) - The pending-consult alert names the action tool before the reply is ready

- **Evidence:** source-verified.
- **Location:** `consultation.ts:1112-1128,1348-1365`.
- **Why:** `consultEnablingTool` ignores arrival, so a pending crop consult already advises `spray_field` (or another action) before the reply exists.
- **Fix:** for unresolved requests name `manage_consultation action=status` and expose the action tool only after resolution.
- **Positive regression:** pending alerts name status; resolved alerts name the action.
- **Negative regression:** the resolved advice alert still names the concrete tool.

---

## Shared notes

- S-01 (alias-only request schema) is AGR-07 and remains.
- S-02 (cancel standing reversal) is confirmed resolved for the agronomist and crop_consultant (`consultation.ts:1490-1510`).
- AGR-05 from the prior run (conflict not forcing a second opinion) is confirmed as AGR-03, with the precise current scope.
- S-04 (forfeiture on cancel) remains as AGR-02, now with an explicit notice.
