# 45 §3.7 Profit — preventive vs reactive vs none (no lane)

Stage verdict: **Not verifiable economically** (source-verified plumbing; no persona-profit evidence exists in source).

## Reconciliation chain (source-verified)

Costs post balanced through `postLedgerEntry` (ledger.ts:147): parts (`shop.ts#pay` repairs/cash), shop repair quote at open, dealer/yard repair (+inventory credit for yard part value, machinery-repair.ts:360-386), Night service (repairs/cash, machinery-system.ts:2663-2680), fuel deliveries (`fuelDeliveryCostCents(litres) = litres×(120+15) − tier`, fuel-pricing.ts:42; tiers 1000L→5%, 500L→2% per lat machinery-labor:29 with no stacking). NAV (`scoreFarmRun` scoring.ts:1033) marks machines at `realisticResaleValueCents` via the canonical write; parts inventory on hand has **no NAV bucket** (shop seam is not in scoring grep — parts value appears only as cash-out until consumed), which is conservative.

Avoided-loss side: breakdown pauses work orders (operator pause, manual resume), grounded stops progress (rate 0), downtime 1–5d by path. No explicit "avoided breakdown loss" credit exists — value shows only as completed work vs paused work in a counterfactual that was never built.

## Missing counterfactuals

Grep of `lifecycle-drivers-environmental.ts` found machinery-adjacent lenses (`cold-start-machinery-farmer`, `flood-machinery-emergency-farmer`, `49-machinery-auction-farmer`) built on synthetic state transforms — none drives the shop loop (order parts → wait lead → open job → complete; or Evening schedule → Night service; or reactive dealer repair) across preventive/reactive/no-maintenance arms on a fixed seed. `personas.ts` maintenanceProbe (:458) is a scripted behaviour probe, not a profit counterfactual. No lens measures downtime hours, breakdown counts, or NAV delta between arms.

## Ruleset note (prompt §3.7 standard vs realism_v1)

Root `README.md` (committed-artifact/context): single ruleset only — former realism_v1 physics are baseline, no `--ruleset` flag. Source grep this audit: odometer/lay-up Night pass "always on" comment (machinery-system.ts:674-678) and upkeep lat notes describe `standard` proxy behaviour in older docs; in current source `get_upkeep`-style proxy seams were not traced for this persona. Reported as: **single-ruleset in current source as far as shop paths traced; no separate standard/realism profit reporting is possible from shop tools** — the requested split is moot rather than failed, with the caveat that lat.md still contains standard-era sentences (documentation drift, Low, in findings).

## Verdict for stage

Technical plumbing would allow a lane to be built (all arms are tool-reachable: preventive = schedule_maintenance/shop service jobs; reactive = repair_machine after breakdown; none = ignore due alerts — noting Night auto-service (§3) contaminates the "none" arm by servicing overdue machines automatically, which any future lane must disable or model). Until such a lane exists and runs (operator authorization), profit/uptime-per-dollar claims are **not established**, and the priced defects in §2/§4/§6 (free bay, lead bypass, dealer NAV arbitrage, flat full-condition service) mean a naive lane would currently measure exploits. Technical: Partial. Economic: Not established (adverse pricing as-is).
