# The specialist-consultant second-opinion farmer

## Verdict
**Playable with manual fallback.** Consultation, second-opinion, contract-review and union-advice tools exist in the dispatcher, but Guided Farm has no consultation or payroll action and Manual has no thread or conflict view.

## Player loop
Book specialist consultations with a written brief, wait for the reply day, read bounded advice with confidence and freshness, book a second specialist when replies conflict, resolve the second opinion, route a sale through contract review, route payroll through union advice, and rebook when a reply goes stale.

## Required actions
- Advice: `request_consultation`, `manage_consultation` (`request`, `status`, `cancel`, `resolve_second_opinion`, `apply_advice`), `get_advice`, `consult_union_rep`.
- Sale gate: `sign_specialty_contract`, `get_specialty_terms`, `settle_specialty_contract`.
- Payroll gate: `pay_payroll`, `set_worker_schedule`, `get_labour_compliance_status`, `get_worker_performance`, `manage_workforce`, `hire_worker`.
- Evidence: `get_notices`, `get_upcoming_obligations`, `get_nav_breakdown`.
- Clock: `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Book a consultation | No | Yes - brief form; consultation ids typed | Generic run only | No advisor card or open-request list |
| Read reply, confidence, freshness | No | Partial - Inbox text | No | No thread view or stale badge |
| Second-opinion resolution | No | Yes via `manage_consultation` action | No | No side-by-side conflict compare |
| Contract-review sale gate | Partial - Sell product only; no specialty contract | Yes | Generic run only | Gate appears only as a failure after the fact |
| Union-advice payroll gate | Partial - workforce tools; no payroll action | Yes | Generic run only | Payroll is Manual-only |
| Fees, caps, staleness | No | Partial - status readout in Inbox | No | Budget and cap not surfaced |

## Critical gaps
- No consultation surface: open requests, due day, specialist, fee, reply text, confidence and staleness are not shown together anywhere.
- No second-opinion compare: two replies cannot be viewed side by side before resolving.
- Gates are reactive: the player learns about contract review or union advice only when a sale or payroll fails; no pre-flight badge or "get review" button exists.
- Consultation ids and specialist ids have no entity pickers; replies are only visible in the trimmed Inbox.
- Guided has no payroll action, so the union-advice half of the loop is Manual-only.
- No seed/opening-scenario choice, no stance/observability control, and the AI cockpit cannot be pointed at this strategy.

## Recommended UX
- Add an **Advisors** card: open requests with specialist, brief, fee, due day and status; replies with confidence, freshness and a Rebook button.
- Add a **Second opinion** compare view that shows both replies and their conflicts before `resolve_second_opinion`.
- Add pre-flight gate badges to the Sell and Payroll dialogs with an inline enabling action.
- Add specialty-contract and payroll actions to Guided, and extend entity options with consultation and contract ids.
- Add seed/scenario/stance fields to session creation and a strategy prompt plus scenario selector to the AI cockpit.

## Priority
P2 - consultations are a cross-domain support loop; the missing thread and gate affordances make it expert-only, but the tools are all present.

## Acceptance script
1. Start a Manual session and book two specialists with a brief.
2. Advance to the reply day and confirm both replies appear with confidence and fee.
3. Compare the replies, resolve the second opinion, and confirm the clearing result.
4. Attempt a specialty sale; confirm it blocks with an enabling contract-review tool, get the review, and sell.
5. Attempt payroll without union advice; confirm it blocks, consult the union rep, and pay.
6. Let a reply go stale and confirm rebooking is required.
7. Open Guided Farm and document that no consultation action exists.

## Core dependencies (out of scope)
- F111-01 (Medium, still open): `resolveSecondOpinion` is single-source clearance gated to agronomist/crop, not a reconciliation of two paid replies.
- F111-02 (Medium, still open): the `request_consultation` alias is not provider-visible.
- Opening-scenario selection is absent from `createRun`/`CreateSessionRequest`; the UI also omits seed, stance and observability.
- Consultation settlement and the sale/payroll gates live in `src/farmbench/engine/consultation.ts` and `src/farmbench/tools/registry/consultation.ts`; this report does not re-audit them.
