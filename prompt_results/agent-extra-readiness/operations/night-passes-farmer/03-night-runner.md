# 03 — Night runner

## Question
Does `runNightAutomations` fire every rule in the documented order?

## Documented intent
Docs: ordered execution — drainage/waste/maintenance/labour then rules then assets then power.

## Source-verified trace
`automation.ts#runNightAutomations`:374-640 has a fixed sequence: infra+succession (382-385), drainage (386), waste (387), annual maintenance (388), labour (389), rules loop (393-580), assets loop (586-624), protected (625-635), power (638). Each enabled rule is visited in `state.automation.rules` order; worn assets are de-duplicated via `wornAssets` set (562-569).

## Runtime probe
Not probed (no Night tick run for this lens).

## Verdict
**WORKS** — execution order is deterministic and the function has a single live caller (see 04).

## Finding and fix
No defect.

**Fix:**
