# Stage 11 — Standing and reputation

**Bottom line:** The accountant is explicitly **standing-neutral and conflict-free**, and that is honest: no consultation code path touches lender standing bands, credit rating or buyer standing. There is no claimed reputation effect with a live caller — the correct outcome for a paid opinion.

## Full trace

| Trace element | Reality | Exact source symbols | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `manage_consultation action=request/status`; status exposes `conflictOfInterest` (false for accountant) | `tools/registry/consultation.ts:70-80`; `engine/consultation.ts:47` | SV |
| Registration / availability predicate | No standing/rating prerequisite | `tools/registry/consultation.ts:19-24` | SV |
| Handler | No standing mutation | `tools/registry/consultation.ts:27-87` | SV |
| Engine mutation | Consultation writes only consultation seam, ledger, finance cash and notices — no `programsState`/`credit`/standing fields | `engine/consultation.ts:246-274,331-344` | SV |
| Scheduler / Night caller | Night resolution writes confidence/suggestion only | `engine/consultation.ts:282-345` | SV |
| Persisted state + invariants | No standing field in `ConsultationRecord`; invariants check only record shape | `engine/consultation.ts:121-136`; `engine/state/invariants-extra.ts:~1010-1044` | SV |
| Observation / alert | Standing bands come from `lenderStandingBand(openBreaches, packageComplete, rating)` via `get_lender_status`, independent of consultations | `engine/lender.ts:849-865` | SV |
| Ledger / NAV settlement | No rating event or standing side-effect from the fee | `engine/consultation.ts:246-274` | SV |
| Design intent | Prompt asks to flag standing-neutral no-conflict specialist explicitly and verify no silent band effect | `plan-prompt/contractors-13-accountant.md:65` | CA |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `conflict=false` for accountant | SV | `consultation.ts:47` |
| Standing bands are STRONG/STABLE/WATCH/RESTRICTED from breaches/package/rating | SV | `lender.ts:849-865` |
| No consultation reference in standing/credit/lender/scoring/alert modules | SV | grep of `consult` across those files returned none |
| Standing-neutral behavior is honest (no advertised reputation effect to wire) | SV | above |

No findings raised in this stage — this is the one stage where documented intent and implementation agree fully.

## 7 gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | `conflictOfInterest` visible in status |
| Reachable | Pass | — |
| Executed | Pass | — |
| Effective | Pass (neutrality) | No band effect, as intended |
| Observable/recoverable | Pass | — |
| Settled/durable | Pass | — |
| Repeatable/economical | Pass | — |

Related findings: none.
