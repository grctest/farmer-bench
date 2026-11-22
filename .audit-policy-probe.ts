import {
  SCORING_POLICY_HASH,
  SCORING_POLICY_VERSION,
  FORCED_LIQUIDATION_HAIRCUTS,
  scoreFarmRun,
} from "./src/farmbench/engine/scoring.ts";
console.log("POLICY", SCORING_POLICY_VERSION, SCORING_POLICY_HASH);
console.log("HAIRCUTS", JSON.stringify(FORCED_LIQUIDATION_HAIRCUTS));
console.log("SCORE_FN", typeof scoreFarmRun);
