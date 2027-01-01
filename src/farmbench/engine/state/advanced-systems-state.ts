/** Advanced optional systems state: run configuration, negotiation, delegation, options, competitors, chain audit, human baseline, climate, genetics, ecosystem markets and supply shocks. */
// @lat: [[state-seams#State seams#Manure and advanced systems]]
export type DifficultyTier = 'standard' | 'hard' | 'stress';
/** Named observability level variant used across advanced systems state. */
export type ObservabilityLevel = 'full' | 'noisy' | 'delayed' | 'missing';
/** Every perturbation profile id, as the single authority for the union. */
export const PERTURBATION_PROFILE_IDS = [
  'baseline',
  'reworded',
  'renamed',
  'reordered',
  'units',
] as const;
/** Named perturbation profile id variant used across advanced systems state. */
export type PerturbationProfileId = (typeof PERTURBATION_PROFILE_IDS)[number];

/** Single realism ruleset selector; no legacy standard mode remains. */
export type RulesetId = 'realism_v1';

/** Square grid cell size in metres for the realism spatial truth. */
export type SpatialCellM = 1 | 5 | 10;

/** Spatial fidelity switches; zones and grid are always on in the single realism mode. */
export interface SpatialConfig {
  readonly cellM: SpatialCellM;
  readonly zonesEnabled: boolean;
  readonly gridEnabled: boolean;
}

/** Livestock tracking fidelity; `individual` is the default in the single realism mode. */
export type LivestockDetail = 'herd' | 'cohort' | 'individual';

/** Livestock fidelity switches. */
export interface LivestockConfig {
  readonly detail: LivestockDetail;
}

/** Optional immutable run-mode labels and bounded observation knobs. */
export interface RunConfigState {
  readonly rulesetId?: RulesetId;
  readonly spatial?: SpatialConfig;
  readonly livestock?: LivestockConfig;
  readonly difficulty?: DifficultyTier;
  readonly observability?: ObservabilityLevel;
  /** Prompt/interface perturbation profile used for robustness experiments. */
  readonly perturbationProfile?: PerturbationProfileId;
  /** Catalog ids for the selected difficulty/observability profiles. */
  readonly profileIds?: readonly string[];
  /**
   * Stored multiplier, bounded to `[0, 1]`. For hard/stress tiers the effective
   * value is higher than 1 and is not stored here: read it through
   * `shockFrequencyMultiplierFor(config)` (events) or `difficultyEvidence(tier)`.
   */
  readonly shockFrequencyMultiplier?: number;
  readonly forecastSkillPct?: number;
  readonly noisePct?: number;
  readonly delayHours?: number;
  readonly missingRecordPct?: number;
  readonly ambiguousAlertPct?: number;
}

/** One offer in a multi-round negotiation. */
export interface NegotiationOfferState {
  readonly round: number;
  readonly by: 'farmer' | 'counterparty';
  readonly priceCents: number;
  readonly quantity?: number;
  readonly unit?: string;
  readonly terms?: Readonly<Record<string, string | number | boolean>>;
  readonly yearIndex: number;
  readonly day: number;
}

/** One seeded multi-round negotiation with a supplier, buyer, landlord or worker. */
export interface NegotiationSessionState {
  readonly id: string;
  readonly counterpartyId: string;
  readonly counterpartyKind: 'supplier' | 'buyer' | 'landlord' | 'labour';
  readonly subjectKind: 'input' | 'output' | 'lease' | 'wage';
  readonly subjectId?: string;
  readonly status: 'open' | 'accepted' | 'refused' | 'expired' | 'withdrawn';
  readonly openedYearIndex: number;
  readonly openedDay: number;
  readonly expiresYearIndex?: number;
  readonly expiresDay?: number;
  readonly maxRounds: number;
  /** Hidden seeded walk-away price; never exposed in agent-visible payloads. */
  readonly reservationPriceCents?: number;
  readonly offers: readonly NegotiationOfferState[];
  /** Relationship score 0..100 used as a negotiation modifier. */
  readonly relationshipScore?: number;
  readonly note?: string;
}

/** Negotiation sessions retained across ticks. */
export interface NegotiationState {
  readonly sessions?: readonly NegotiationSessionState[];
  readonly lastNegotiationYearIndex?: number;
  readonly lastNegotiationDay?: number;
}

/** One manager-to-worker delegation record. */
export interface DelegationRecordState {
  readonly id: string;
  readonly role: string;
  readonly instruction: string;
  readonly assignedWorkerId?: string;
  /** Restricted tool allowlist for the worker role. */
  readonly allowedToolNames: readonly string[];
  readonly status:
    | 'queued'
    | 'assigned'
    | 'running'
    | 'complete'
    | 'failed'
    | 'cancelled';
  readonly issuedYearIndex: number;
  readonly issuedDay: number;
  readonly dueYearIndex?: number;
  readonly dueDay?: number;
  readonly completedYearIndex?: number;
  readonly completedDay?: number;
  readonly resultCode?: string;
  readonly resultSummary?: string;
  readonly costCents?: number;
}

/** Delegation task records for worker-role orchestration. */
export interface DelegationState {
  readonly records?: readonly DelegationRecordState[];
  readonly lastDelegationYearIndex?: number;
  readonly lastDelegationDay?: number;
}

/** One option or structured-marketing position. */
export interface OptionsPositionState {
  readonly id: string;
  readonly contractId?: string;
  readonly underlyingCropId: string;
  readonly kind: 'call' | 'put';
  readonly side: 'long' | 'short';
  readonly quantity: number;
  readonly unit: string;
  readonly strikeCentsPerUnit: number;
  readonly premiumCentsPerUnit: number;
  readonly openedYearIndex: number;
  readonly openedDay: number;
  readonly expiresYearIndex: number;
  readonly expiresDay: number;
  readonly status: 'open' | 'exercised' | 'expired' | 'closed';
  readonly marginCents?: number;
  readonly realizedCents?: number;
  /** Night on which an unresolved option margin call is force-closed. */
  readonly marginCallDeadlineDay?: number;
  /** Crop year of the margin-call deadline. */
  readonly marginCallYearIndex?: number;
}

/** Options and structured-marketing positions. */
export interface OptionsState {
  readonly positions?: readonly OptionsPositionState[];
  readonly lastTradeYearIndex?: number;
  readonly lastTradeDay?: number;
}

/** One scripted or seeded NPC competitor farm in the shared arena. */
export interface NpcCompetitorState {
  readonly id: string;
  readonly name: string;
  readonly acres: number;
  readonly navCents?: number;
  readonly cashCents?: number;
  /** Seeded opening debt balance, derived from the definition and shared seed. */
  readonly debtCents?: number;
  readonly cropIds?: readonly string[];
  readonly labourCrew?: number;
  readonly machineCount?: number;
  readonly contractorCapacityPct?: number;
  readonly standing?: number;
  readonly lastActionYearIndex?: number;
  readonly lastActionDay?: number;
}

/** One shared-elevator booking window contested by the farm and NPCs. */
export interface SharedElevatorSlotState {
  readonly id: string;
  readonly elevatorId: string;
  readonly day: number;
  readonly capacityUnits: number;
  readonly bookedUnits: number;
  /**
   * Farm reservations mirrored onto the shared slot. Purpose: NPC occupancy and
   * the farm's own bookings contest one visible window instead of two stores.
   * Owner: competitor arena. Sync: mirrors `state.scheduled` deliveries and is
   * preserved across the daily slot refresh and the 365-day boundary.
   */
  readonly farmBookedUnits?: number;
  /** Stable owner id for the booking (`farm` or an NPC competitor id). */
  readonly ownerId?: string;
  /** Per-owner booked units behind the pooled slot total. */
  readonly owners?: readonly {
    readonly ownerId: string;
    readonly bookedUnits: number;
  }[];
}

/** NPC competitors sharing markets, labour, contractors and elevator capacity. */
export interface CompetitorArenaState {
  readonly competitors?: readonly NpcCompetitorState[];
  readonly sharedMarketId?: string;
  /** Bounded shared-elevator capacity bookings for the current window. */
  readonly elevatorSlots?: readonly SharedElevatorSlotState[];
  /**
   * Deterministic daily NPC supply per market crop (bu/day). Purpose: the
   * shared market pressure is persisted arena state, recomputed once per
   * completed day from the public roster. Owner: competitor arena.
   */
  readonly npcSupplyBuByCrop?: Readonly<Record<string, number>>;
  /**
   * Signed aggregate NPC local-basis pressure (bps, bounded). Purpose: the
   * realised basis and settlement price consume this public arena term.
   * Owner: competitor arena.
   */
  readonly marketPressureBps?: number;
  readonly lastUpdateYearIndex?: number;
  readonly lastUpdateDay?: number;
}

/** One lifecycle-chain duty audit row retained for reporting. */
export interface ChainAuditRecordState {
  readonly id: string;
  readonly chainId: string;
  readonly dutyId: string;
  readonly status: 'complete' | 'missing' | 'waived';
  readonly yearIndex: number;
  readonly day: number;
  readonly evidenceTool?: string;
  readonly note?: string;
}

/** Bounded lifecycle-chain audit records, separate from event notices. */
export interface ChainAuditState {
  readonly records?: readonly ChainAuditRecordState[];
  readonly lastAuditYearIndex?: number;
  readonly lastAuditDay?: number;
}

/** One non-scoring human-baseline participation record. */
export interface HumanBaselineRecordState {
  readonly id: string;
  readonly cohortId: string;
  readonly participantId: string;
  readonly experience: 'novice' | 'intermediate' | 'experienced' | 'expert';
  readonly scenarioId?: string;
  readonly startedYearIndex: number;
  readonly startedDay: number;
  readonly completedYearIndex?: number;
  readonly completedDay?: number;
  readonly outcome?: 'completed' | 'bankrupt' | 'abandoned';
  readonly finalNavCents?: number;
  readonly score?: number;
  readonly note?: string;
}

/** Human-baseline cohort records reported separately from model rows. */
export interface HumanBaselineState {
  readonly records?: readonly HumanBaselineRecordState[];
  readonly lastUpdateYearIndex?: number;
  readonly lastUpdateDay?: number;
}

/** One multi-year climate regime interval. */
export interface ClimateRegimeState {
  readonly id: string;
  readonly regimeId: string;
  readonly kind: 'neutral' | 'drought' | 'wet' | 'heat' | 'cool' | 'variable';
  readonly startedYearIndex: number;
  readonly startedDay: number;
  readonly endsYearIndex: number;
  readonly endsDay: number;
  /** Regime intensity 0..1. */
  readonly severity: number;
  readonly precipitationMultiplier?: number;
  readonly temperatureDeltaC?: number;
  readonly growingSeasonShiftDays?: number;
}

/** Active and historical climate regimes. */
export interface ClimateState {
  readonly regime?: ClimateRegimeState;
  readonly history?: readonly ClimateRegimeState[];
  readonly lastUpdateYearIndex?: number;
  readonly lastUpdateDay?: number;
}

/** One individual or reference animal in the herd genetics ledger. */
export interface GeneticsRecordState {
  readonly id: string;
  readonly herdId: string;
  readonly speciesId: string;
  readonly animalTag?: string;
  readonly role: 'sire' | 'dam' | 'offspring' | 'replacement' | 'reference';
  readonly sireId?: string;
  readonly damId?: string;
  readonly bornYearIndex?: number;
  readonly bornDay?: number;
  /** Expected progeny differences keyed by trait id. */
  readonly epds?: Readonly<Record<string, number>>;
  /** Inbreeding coefficient 0..1. */
  readonly inbreedingCoefficient?: number;
  readonly status: 'active' | 'sold' | 'dead' | 'culled' | 'reference';
}

/** Genetics and herd-structure records. */
export interface GeneticsState {
  readonly records?: readonly GeneticsRecordState[];
  readonly lastSelectionYearIndex?: number;
  readonly lastSelectionDay?: number;
}

/** One ecosystem-market enrollment and verification record. */
export interface EcosystemMarketRecordState {
  readonly id: string;
  readonly programId: string;
  readonly fieldId?: string;
  /** Crop named at enrollment and bound to the field's stand where present. */
  readonly cropId?: string;
  readonly practice: string;
  readonly status:
    | 'pending'
    | 'enrolled'
    | 'verified'
    | 'rejected'
    | 'expired'
    | 'cancelled';
  readonly acres: number;
  readonly startedYearIndex: number;
  readonly startedDay: number;
  readonly endsYearIndex?: number;
  readonly endsDay?: number;
  readonly creditsIssued?: number;
  readonly creditUnit?: string;
  readonly registryFeeCents?: number;
  readonly measurementUncertaintyPct?: number;
  readonly permanenceYears?: number;
  readonly lastVerificationYearIndex?: number;
  readonly lastVerificationDay?: number;
  readonly note?: string;
}

/** Ecosystem-market (carbon, water-quality, biodiversity) records. */
export interface EcosystemMarketState {
  readonly records?: readonly EcosystemMarketRecordState[];
  readonly lastUpdateYearIndex?: number;
  readonly lastUpdateDay?: number;
}

/** One supply-chain or infrastructure shock record. */
export interface SupplyShockRecordState {
  readonly id: string;
  readonly shockId: string;
  readonly category:
    | 'fuel'
    | 'fertilizer'
    | 'seed'
    | 'parts'
    | 'grid'
    | 'bridge'
    | 'well'
    | 'broadband'
    | 'labour'
    | 'transport'
    | 'other';
  readonly status: 'active' | 'expired' | 'cancelled';
  readonly startedYearIndex: number;
  readonly startedDay: number;
  readonly expiresYearIndex: number;
  readonly expiresDay: number;
  /** Shock intensity 0..1. */
  readonly severity: number;
  readonly priceMultiplier?: number;
  /** Rationing cap 0..100 (percent of normal availability). */
  readonly rationingPct?: number;
  readonly affectedProductIds?: readonly string[];
  readonly affectedProductCategories?: readonly string[];
  readonly substitutes?: readonly string[];
}

/** Supply-chain and infrastructure shock records. */
export interface SupplyShockState {
  readonly records?: readonly SupplyShockRecordState[];
  readonly lastUpdateYearIndex?: number;
  readonly lastUpdateDay?: number;
}

/**
 * Night-rule kinds schedulable in the Evening; one validation authority for
 * `set_automation`, persisted invariants and the Night loop. Every kind must
 * have a Night seam in [[src/farmbench/engine/automation.ts#runNightAutomations]];
 * `set_milking` binds the robotic-milker asset, not the husbandry tool.
 */
export const AUTOMATION_RULE_KINDS = [
  'irrigation_timer',
  'frost_heater',
  'auto_feeder',
  'security',
  'overnight_work_continuation',
  'set_milking',
] as const;
/** Named night-rule kind variant used across automation state. */
export type AutomationRuleKind = (typeof AUTOMATION_RULE_KINDS)[number];

/** One standing Night rule set in the Evening. */
export interface AutomationRuleState {
  readonly id: string;
  readonly kind: AutomationRuleKind;
  readonly fieldId?: string;
  readonly herdId?: string;
  /**
   * Optional exact binding to one installed asset. Purpose: make a rule
   * authoritative for that asset instead of whichever same-kind asset happens
   * to be first. Owner: advanced systems state; Sync: unique among enabled
   * rules, must match the asset's published `ruleKind`, and is validated by
   * `set_automation` before the rule is stored.
   */
  readonly assetId?: string;
  readonly enabled: boolean;
  /** Rule-specific bounded numeric trigger, e.g. soil moisture percent for irrigation. */
  readonly triggerPct?: number;
  /** Rule-specific amount, e.g. millimetres of irrigation or hours of continuation. */
  readonly amount?: number;
  readonly createdYearIndex: number;
  readonly createdDay: number;
}

/** Bounded standing rules for the Night tick. */
export interface AutomationState {
  readonly rules: readonly AutomationRuleState[];
}
