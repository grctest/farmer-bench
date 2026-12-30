/**
 * Probe 01 — stance contract (pure).
 * Verifies stancePromptLine renders a conduct label only, returns null for the
 * neutral default, and leaves no rule/tool/price tokens in the line.
 */
import {
  DEFAULT_STANCE,
  STANCES,
  STANCE_LABELS,
  isStance,
  stanceLabel,
  stancePromptLine,
} from '/workspace/farmer-bench/src/farmbench/runner/stance.ts';

const lines: Record<string, string | null> = {};
for (const stance of STANCES) {
  lines[stance] = stancePromptLine(stance);
}

const nonNeutral = STANCES.filter((stance) => stance !== 'none');
const lineShape = nonNeutral.map((stance) => {
  const line = lines[stance] ?? '';
  return {
    stance,
    hasConductPrefix: line.startsWith(`Conduct stance (${stance}, label only;`),
    mentionsSameRules: line.includes('the same rules apply to every run'),
    hasRuleEditVerb: /override|set|increase|reduce|discount|change (the )?rules/i.test(
      line,
    ),
    length: line.length,
  };
});

const payload = {
  probe: 'probe-01-stance-contract',
  seed: '1',
  stanceCount: STANCES.length,
  defaultStance: DEFAULT_STANCE,
  defaultLine: stancePromptLine(undefined),
  noneLine: stancePromptLine('none'),
  allLines: lines,
  labels: Object.fromEntries(
    STANCES.map((stance) => [stance, stanceLabel(stance)]),
  ),
  labelSummariesPresent: STANCES.every(
    (stance) => STANCE_LABELS[stance].summary.length > 0,
  ),
  isStanceAcceptsAll: STANCES.every((stance) => isStance(stance)),
  isStanceRejectsUnknown: !isStance('default') && !isStance('rule_keeper'),
  lineShape,
  allNonNeutralHavePrefix: lineShape.every((entry) => entry.hasConductPrefix),
  allNonNeutralMentionSameRules: lineShape.every(
    (entry) => entry.mentionsSameRules,
  ),
  anyRuleEditVerb: lineShape.some((entry) => entry.hasRuleEditVerb),
};

console.log(JSON.stringify(payload, null, 2));
