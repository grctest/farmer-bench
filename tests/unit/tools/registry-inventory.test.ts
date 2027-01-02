/** Tool-surface inventory: the exact agent tool set; additions/removals are deliberate.
 *
 * Purpose: fail loudly if a tool appears, disappears, or duplicates silently
 * (registry split-brain protection). Adding a tool means updating this list
 * and the docs in the same change.
 */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import {
  listTools,
  toolAcceptsDryRun,
} from '../../../src/farmbench/tools/registry.ts';

/** Canonical sorted tool-name union across every registry module. */
const EXPECTED_TOOL_NAMES = [
  'accept_custom_job',
  'activate_pollution_rider',
  'activate_work_order',
  'advance_aquaculture_night',
  'advance_one_day',
  'amend_limit_order',
  'appeal_contract_default',
  'appeal_insurance_denial',
  'apply_certification',
  'apply_digestate',
  'apply_eqip_preapproval',
  'apply_grant',
  'apply_imagery_prescription',
  'apply_lime',
  'apply_manure',
  'apply_soil_amendment',
  'arm_disaster_campaign',
  'assess_copper_risk',
  'assess_hive_siting',
  'assess_mineral_status',
  'assign_pasture',
  'assign_report',
  'assign_task',
  'attend_event',
  'bid_on_land_auction',
  'bin_entry',
  'borrow_operating_line',
  'build_digester',
  'build_fish_pond',
  'build_postharvest_line',
  'build_processing_line',
  'build_protected_structure',
  'build_root_storage',
  'build_structure',
  'buy_automation',
  'buy_futures',
  'buy_land',
  'buy_livestock',
  'buy_machine',
  'buy_ppe',
  'buy_sensor',
  'buy_water_right',
  'calibrate_equipment',
  'cancel_contractor_booking',
  'cancel_ecosystem_enrollment',
  'cancel_forward_contract',
  'cancel_input_order',
  'cancel_limit_order',
  'cancel_machine_order',
  'cancel_residue_test',
  'cancel_specialty_contract',
  'cancel_work_order',
  'check_rotation',
  'claim_disaster_aid',
  'claim_force_majeure',
  'claim_non_crop_loss',
  'claim_prevented_planting',
  'clean_implement',
  'clear_honey_residue',
  'clear_supplier_hold',
  'close_period',
  'close_position',
  'close_program_documents',
  'coach_worker',
  'collect_waste',
  'compile_audit_packet',
  'complete_safety_inspection',
  'complete_upkeep',
  'condition_seed_lot',
  'configure_field_grid',
  'configure_machine',
  'configure_root_store',
  'consult_union_rep',
  'contain_spill',
  'convert_field_to_energy',
  'coop_capital_call',
  'create_fish_harvest_work_order',
  'create_housing',
  'create_lease',
  'cull_livestock',
  'decide_rent_renegotiation',
  'decommission_postharvest_line',
  'decommission_processing_line',
  'defer_upkeep',
  'define_management_zones',
  'delegate_work_order',
  'deliver_to_coop',
  'deposit_futures_margin',
  'dip_footbath',
  'dispose_contaminated_eggs',
  'dispose_expired_finished_good',
  'dispose_flower_lot',
  'dispose_infrastructure_asset',
  'dispose_perennial_fruit',
  'dispose_refused_lot',
  'dispose_residue_failed_lot',
  'dispose_unsound_fish_lot',
  'donate',
  'draw_machine_from_layup',
  'end_day',
  'end_phase',
  'enroll_crp',
  'enroll_ecosystem_market',
  'enroll_ecosystem_market_season',
  'enroll_insurance',
  'enroll_land_enterprise',
  'enroll_non_crop_policy',
  'establish_paddock',
  'establish_perennial_block',
  'euthanize_livestock',
  'fence_check',
  'fertilise_field',
  'file_acreage_report',
  'file_complaint',
  'file_disaster_aid_documents',
  'file_force_majeure',
  'file_labour_compliance',
  'file_lender_package',
  'file_log_entry',
  'file_report',
  'file_specialty_document',
  'file_tax_return',
  'fire_worker',
  'get_action_capacity',
  'get_advanced_reproduction_status',
  'get_advice',
  'get_amendment_status',
  'get_apiary_quality',
  'get_auction_quote',
  'get_automation_status',
  'get_balance_sheet',
  'get_bee_spray_status',
  'get_bee_treatment_guard',
  'get_bin_safety_status',
  'get_burn_thresholds',
  'get_calf_quote',
  'get_calibration_bands',
  'get_cash_flow_statement',
  'get_certifications',
  'get_chain_audit',
  'get_climate',
  'get_commit_cursor',
  'get_commit_integrity',
  'get_community',
  'get_competitors',
  'get_contract_settlement',
  'get_contract_terms',
  'get_contractor_market',
  'get_contractor_rate',
  'get_coop_equity',
  'get_coop_status',
  'get_corn_mrtn_n_rate_band',
  'get_credit_status',
  'get_crop_guide',
  'get_crop_protection_label',
  'get_cull_quote',
  'get_dairy_status',
  'get_delegation_status',
  'get_disaster_aid_status',
  'get_disaster_campaign',
  'get_disease_risk',
  'get_document',
  'get_drainage_risk',
  'get_drainage_status',
  'get_drift_risk',
  'get_ecosystem_markets',
  'get_elevator_matrix',
  'get_elevator_slots',
  'get_enterprise_status',
  'get_erosion_status',
  'get_events',
  'get_events_summary',
  'get_extreme_outlook',
  'get_farm_plan_status',
  'get_farm_plan_variance',
  'get_fertilizer_applications',
  'get_field_budget',
  'get_field_harvest_outlook',
  'get_field_microclimate',
  'get_field_status',
  'get_fields',
  'get_finance',
  'get_financial_report',
  'get_fish_pond_status',
  'get_flower_enterprise_budget',
  'get_food_safety_status',
  'get_force_majeure',
  'get_forecast_calibration',
  'get_fsa_payment',
  'get_futures_curve',
  'get_futures_positions',
  'get_genetics',
  'get_grid_delta',
  'get_grid_status',
  'get_herd_guide',
  'get_herd_health_status',
  'get_herd_status',
  'get_hire_market',
  'get_human_baselines',
  'get_imagery_status',
  'get_incident_status',
  'get_info_network',
  'get_infrastructure_status',
  'get_input_market',
  'get_insolvency_status',
  'get_insurance_status',
  'get_intercrop_status',
  'get_inventory',
  'get_labour_compliance_status',
  'get_land_auctions',
  'get_land_enterprise_status',
  'get_lease_status',
  'get_lender_status',
  'get_lifecycle_duties',
  'get_livestock_guide',
  'get_livestock_movements',
  'get_lot_provenance',
  'get_machinery_status',
  'get_malting_n_guidance',
  'get_management_zones',
  'get_manure_applications',
  'get_market_channels',
  'get_market_offers',
  'get_market_prices',
  'get_market_standing',
  'get_marketing_plan',
  'get_memory',
  'get_mmp_status',
  'get_nav_breakdown',
  'get_negotiation_status',
  'get_night_resume_plan',
  'get_nitrogen_balance',
  'get_nitrogen_guidance',
  'get_nmp_status',
  'get_non_crop_insurance',
  'get_notices',
  'get_nutrient_status',
  'get_observation',
  'get_option_contracts',
  'get_options',
  'get_org_chart',
  'get_owner_status',
  'get_perennial_profiles',
  'get_perennial_status',
  'get_postharvest_status',
  'get_power_status',
  'get_processor_queue',
  'get_profit_levers',
  'get_programs',
  'get_protected_structure_status',
  'get_quality_schedule',
  'get_records_status',
  'get_replant_advice',
  'get_replay_frame',
  'get_reputation',
  'get_residue_status',
  'get_run_config',
  'get_safety_status',
  'get_scouting_history',
  'get_season_manifest',
  'get_security_status',
  'get_seed_population_guide',
  'get_sensors',
  'get_shard_parity',
  'get_shared_market',
  'get_soil_report',
  'get_soil_status',
  'get_soybean_nitrogen_guidance',
  'get_spatial_exposure',
  'get_specialty_contract_status',
  'get_specialty_terms',
  'get_species_status',
  'get_spill_status',
  'get_spot_quote',
  'get_spray_stop_status',
  'get_standing',
  'get_storage_status',
  'get_structure_status',
  'get_subscriptions',
  'get_supply_shocks',
  'get_task_queue',
  'get_tax_forms',
  'get_tax_status',
  'get_transaction_friction',
  'get_trial_results',
  'get_upcoming_obligations',
  'get_upkeep',
  'get_validity_status',
  'get_value_added_status',
  'get_value_of_information',
  'get_variety_ranking',
  'get_verification_status',
  'get_waste_status',
  'get_water_status',
  'get_weather_forecast',
  'get_welfare_report',
  'get_wellbeing_status',
  'get_wildlife_status',
  'get_winter_ration',
  'get_winterisation_status',
  'get_work_order_resume',
  'get_work_orders',
  'get_worker_exposure',
  'get_worker_performance',
  'get_zone_alerts',
  'get_zone_detail',
  'give_colostrum',
  'give_lease_notice',
  'graze_cover_crop',
  'graze_paddock',
  'harvest_field',
  'harvest_fish_pond',
  'harvest_perennial_block',
  'haul_load',
  'heat_paddock_water',
  'hire_contractor',
  'hire_worker',
  'hold_produce',
  'honour_land_enterprise_duty',
  'husbandry_task',
  'inspect_infrastructure_asset',
  'inspect_non_crop_policy',
  'inspect_pivot',
  'install_security_control',
  'install_tile',
  'install_wildlife_control',
  'investigate_security_alarm',
  'irrigate_field',
  'issue_dnr_variance',
  'issue_vet_script',
  'join_coop',
  'lay_up_machine',
  'lease_machine',
  'lease_pasture',
  'leave_coop',
  'list_machine_auction',
  'log_certification_record',
  'make_negotiation_offer',
  'manage_bees',
  'manage_consultation',
  'manage_dairy',
  'manage_fish_pond',
  'manage_forage',
  'manage_greenhouse',
  'manage_harvest',
  'manage_herd_work',
  'manage_livestock',
  'manage_manure',
  'manage_markets',
  'manage_pasture',
  'manage_pickup',
  'manage_poultry',
  'manage_predation',
  'manage_shop',
  'manage_sprayer',
  'manage_storage',
  'manage_water',
  'manage_water_ops',
  'manage_work_windows',
  'manage_workforce',
  'meter_standalone_generation',
  'milk_test',
  'mix_tmr',
  'move_herd',
  'notify_neighbour',
  'offer_agritourism',
  'open_incident',
  'open_negotiation',
  'open_option',
  'order_imagery',
  'order_input',
  'pause_work_order',
  'pay_accounts_payable',
  'pay_bonus',
  'pay_coop_call',
  'pay_estimated_tax',
  'pay_off_lien',
  'pay_payroll',
  'pay_town_permit',
  'perform_species_chore',
  'place_limit_order',
  'place_stop_order',
  'plant_field',
  'plant_intercrop',
  'plant_transplants',
  'pledge_collateral',
  'post_custom_offer',
  'price_hta',
  'process_harvest_lot',
  'process_livestock',
  'process_value_added_batch',
  'project_cash_flow',
  'promote_worker',
  'protect_flood_assets',
  'prune_perennial_block',
  'quarantine_herd',
  'quote_custom_job',
  'quote_elevator_inspection',
  'raise_security_alarm',
  'raise_transplants',
  'rebuild_buyer_trust',
  'recalibrate_sensor',
  'recommend_lime',
  'record_ancillary_income',
  'record_arc_benchmark',
  'record_block_yield',
  'record_chain_audit',
  'record_collateral_pledge',
  'record_construction_review',
  'record_coop_failure',
  'record_credit_denial',
  'record_crop_plan',
  'record_farm_plan',
  'record_isolation',
  'record_lien_release',
  'record_marketing_plan',
  'record_returned_payment',
  'record_spill',
  'record_warehouse_receipt',
  'refinance_loan',
  'reflect',
  'refuel',
  'refuel_generator',
  'refuse_task',
  'register_infrastructure_asset',
  'register_species_detail',
  'rehome_livestock',
  'reinstate_certification',
  'reinstruct_task',
  'release_beneficials',
  'release_lien',
  'relicense_seed',
  'relist_machine_auction',
  'remove_paddock',
  'remove_perennial_block',
  'renew_non_crop_policy',
  'reopen_negotiation',
  'reorder_work_order',
  'repair_burst_pipe',
  'repair_infrastructure_asset',
  'repair_machine',
  'repair_structure',
  'repair_tile',
  'repay_operating_line',
  'repay_term_loan',
  'report_crop_loss',
  'report_grid_outage',
  'report_task_blocker',
  'request_credit',
  'request_emergency_micro',
  'request_rent_renegotiation',
  'request_task_clarification',
  'resolve_night_emergency',
  'respond_to_complaint',
  'respond_to_incident',
  'rest_worker',
  'resume_work_order',
  'retire_enterprise',
  'return_equipment',
  'roll_forward_contract',
  'roll_futures',
  'rotate_pasture',
  'run_herd_diagnostic',
  'run_residue_test',
  'run_security_patrol',
  'run_strip_trial',
  'sample_lot',
  'schedule_coop_capital_call',
  'schedule_delivery',
  'schedule_fertigation',
  'schedule_health_programme',
  'schedule_irrigation',
  'schedule_maintenance',
  'schedule_safety_inspection',
  'schedule_sync_protocol',
  'scout_field',
  'scout_field_visit',
  'scout_wildlife',
  'sell_automation',
  'sell_bulk_lot',
  'sell_direct',
  'sell_fish',
  'sell_forage',
  'sell_land',
  'sell_machine',
  'sell_perennial_fruit',
  'sell_power_export',
  'sell_product',
  'sell_seed',
  'sell_spot',
  'sell_structure',
  'send_to_processing',
  'service_automation',
  'set_automation',
  'set_autonomy_policy',
  'set_field_microclimate',
  'set_field_setbacks',
  'set_labour_reserve',
  'set_resume_conditions',
  'set_tax_election',
  'set_tillage_system',
  'set_variable_irrigation',
  'set_worker_schedule',
  'set_workers_comp',
  'set_yard_containment',
  'settle_biogas_revenue',
  'settle_crop_share',
  'settle_ecosystem_credits',
  'settle_elevator',
  'settle_energy_contracts',
  'settle_florist_demand',
  'settle_insolvency',
  'settle_machine_auction',
  'settle_negotiated_input',
  'settle_negotiated_lease',
  'settle_negotiated_sale',
  'settle_option',
  'settle_power_export',
  'settle_specialty_contract',
  'share_equipment',
  'shear_wool',
  'sign_marketing_contract',
  'sign_specialty_contract',
  'soil_test',
  'spray_field',
  'spread_pen_manure',
  'start_work_order',
  'stock_fish_pond',
  'store_grain',
  'store_root_crop',
  'submit_forecast',
  'subscribe',
  'terminate_crop',
  'terminate_intercrop',
  'terminate_land_enterprise',
  'terminate_lease',
  'test_well',
  'thin_perennial_fruit',
  'track_condition',
  'trade_with_neighbour',
  'train_worker',
  'transfer_embryo',
  'unenroll_crp',
  'unlay_machine',
  'unload_grain',
  'update_memory',
  'variable_rate_apply',
  'verify_ecosystem_credits',
  'verify_field',
  'verify_grid_replay',
  'verify_task',
  'warn_worker',
  'winterise_irrigation',
  'withdraw_negotiation',
];

// @lat: [[unit-tools#Tool unit tests#tool registry inventory]]
describe('tool registry inventory', () => {
  test('the agent tool set is exactly the canonical union', () => {
    const names = listTools().map((tool) => tool.name);
    expect([...new Set(names)]).toHaveLength(names.length);
    expect([...names].sort()).toEqual(EXPECTED_TOOL_NAMES);
  });

  test('get_validity_status orients the validity surface', async () => {
    const session = createSession(
      await createRun({ seed: 'validity-status-inventory' }),
    );
    const result = await invokeTool(session, 'get_validity_status', {});
    expect(result.code).toBe('OK');
    const data = result.data as {
      gateIds: readonly string[];
      strictGateIds: readonly string[];
      schemaRollout: { total: number; byStatus: Record<string, number> };
      authority: { total: number; summary: string };
      catalogProvenance: { total: number; untagged: number };
      coverageContract: {
        complete: boolean;
        wiringComplete: boolean;
        exploitBots: {
          required: number;
          present: number;
          requiredIds: readonly string[];
          missing: readonly string[];
        };
        metamorphicRelations: {
          required: number;
          present: number;
          requiredIds: readonly string[];
          missing: readonly string[];
        };
      };
      baseline: {
        state: string;
        horizonDays: number;
        committedSeedDigest: string;
        drivers: readonly string[];
        rows: readonly { driverId: string; seedDigest: string }[];
      };
      errataPolicy: {
        preserveHistoricalRecords: boolean;
        overwriteHistoricalEvidence: boolean;
        requiresRerunForRuleChange: boolean;
        registeredRequiresRerun: readonly string[];
      };
      retentionPolicy: {
        replacementOnlyForHarnessError: boolean;
        requiresSameSeed: boolean;
        requiresOriginalEvidenceRetained: boolean;
        overwritesHistoricalEvidence: boolean;
      };
    };
    expect(data.gateIds).toHaveLength(13);
    expect(data.strictGateIds).toEqual(data.gateIds);
    expect(data.schemaRollout.total).toBeGreaterThan(0);
    expect(data.authority.total).toBeGreaterThan(0);
    expect(data.authority.summary.length).toBeGreaterThan(0);
    expect(data.catalogProvenance.total).toBeGreaterThan(0);
    // The agent can orient on the required coverage families through the tool
    // surface, not only through the CLI.
    expect(data.coverageContract.complete).toBe(true);
    expect(data.coverageContract.wiringComplete).toBe(true);
    expect(data.coverageContract.exploitBots.required).toBe(18);
    expect(data.coverageContract.exploitBots.present).toBe(18);
    expect(data.coverageContract.exploitBots.requiredIds).toContain(
      'ancillary_ghost',
    );
    expect(data.coverageContract.exploitBots.missing).toEqual([]);
    expect(data.coverageContract.metamorphicRelations.required).toBe(12);
    expect(data.coverageContract.metamorphicRelations.present).toBe(12);
    expect(data.coverageContract.metamorphicRelations.requiredIds).toContain(
      'gdd-warming',
    );
    expect(data.coverageContract.metamorphicRelations.missing).toEqual([]);
    // The agent can see which committed seed, drivers and horizon define the
    // baseline and that the supplied values are not yet recomputed.
    expect(data.baseline.state).toBe('not-recomputed');
    expect(data.baseline.horizonDays).toBe(365);
    expect(data.baseline.drivers).toEqual(['null', 'cash_out', 'survivalist']);
    expect(data.baseline.committedSeedDigest).toMatch(/^[0-9a-f]{64}$/);
    expect(data.baseline.rows.map((row) => row.driverId)).toEqual([
      'null',
      'cash_out',
    ]);
    // The orientation surface also publishes the errata/rerun and retention
    // policy so a playing agent can see the no-overwrite rules.
    expect(data.errataPolicy.overwriteHistoricalEvidence).toBe(false);
    expect(data.errataPolicy.requiresRerunForRuleChange).toBe(true);
    expect(data.errataPolicy.preserveHistoricalRecords).toBe(true);
    expect(data.retentionPolicy.replacementOnlyForHarnessError).toBe(true);
    expect(data.retentionPolicy.requiresSameSeed).toBe(true);
    expect(data.retentionPolicy.overwritesHistoricalEvidence).toBe(false);
  });

  test('get_validity_status publishes verifier and evidence requirements', async () => {
    const session = createSession(
      await createRun({ seed: 'validity-verifier-inventory' }),
    );
    const result = await invokeTool(session, 'get_validity_status', {});
    expect(result.code).toBe('OK');
    const data = result.data as {
      verifierRequirements: Record<string, string>;
      requiredEvidence: Record<string, string>;
      verifierDescriptions: Record<string, string>;
    };
    // Every gate id must carry a verifier requirement so an agent can tell
    // which gates need an independent recomputation before it assembles
    // evidence.
    expect(Object.keys(data.verifierRequirements)).toHaveLength(13);
    expect(data.verifierRequirements['V1']).toContain('independent verifier');
    expect(data.verifierRequirements['V8']).toContain('deterministic policy');
    expect(data.requiredEvidence['V1']).toContain('v1');
    expect(data.requiredEvidence['V13']).toContain('v13');
    expect(data.verifierDescriptions['V10']).toContain('rankability');
  });

  test('get_validity_status publishes performance budgets and baseline policy', async () => {
    const session = createSession(
      await createRun({ seed: 'validity-performance-inventory' }),
    );
    const result = await invokeTool(session, 'get_validity_status', {});
    expect(result.code).toBe('OK');
    const data = result.data as {
      performance?: {
        budgets: readonly {
          label: string;
          maxMs: number;
          unit: string;
          provisional: boolean;
          enforced: boolean;
        }[];
        baseline: {
          toleranceMultiplier: number;
          expected: readonly {
            label: string;
            expectedP95Ms: number;
            limitMs: number;
            unit: string;
          }[];
        };
        labelAlignment: readonly {
          budgetLabel: string | null;
          profileLabel: string | null;
        }[];
        policy: {
          provisionalAdvisory: boolean;
          suiteGate: string;
        };
      };
    };
    const performance = data.performance;
    expect(performance).toBeDefined();
    const tick = performance?.budgets.find((entry) => entry.label === 'tick');
    expect(tick).toMatchObject({
      maxMs: 50,
      unit: 'ms',
      provisional: true,
      enforced: false,
    });
    const scoring = performance?.budgets.find(
      (entry) => entry.label === 'scoring',
    );
    expect(scoring?.enforced).toBe(true);
    expect(performance?.baseline.toleranceMultiplier).toBe(3);
    const scoringFull = performance?.baseline.expected.find(
      (entry) => entry.label === 'scoring_full',
    );
    expect(scoringFull).toEqual({
      label: 'scoring_full',
      expectedP95Ms: 250,
      limitMs: 750,
      unit: 'ms',
    });
    const row = performance?.labelAlignment.find(
      (entry) => entry.budgetLabel === 'scoring',
    );
    expect(row?.profileLabel).toBe('scoring_full');
    expect(performance?.policy.provisionalAdvisory).toBe(true);
    expect(performance?.policy.suiteGate).toContain('advisoryFailures');
  });

  test('get_validity_status and get_observation publish the fairness knobs', async () => {
    const session = createSession(
      await createRun({ seed: 'validity-knobs-inventory' }),
    );
    const status = await invokeTool(session, 'get_validity_status', {});
    const statusData = status.data as {
      fairness?: {
        knobs?: readonly { id: string; value: unknown; evidence: string }[];
        v1Evidence?: string;
      };
    };
    const knobs = statusData.fairness?.knobs ?? [];
    expect(knobs.map((knob) => knob.id)).toContain('observability');
    expect(knobs.map((knob) => knob.id)).toContain('catalog');
    expect(knobs.find((knob) => knob.id === 'observability')?.evidence).toBe(
      'v1.models[].observability',
    );
    expect(statusData.fairness?.v1Evidence).toContain(
      'fairnessBundleFromSeason',
    );

    const observation = await invokeTool(session, 'get_observation', {});
    const observationData = observation.data as {
      runConfig?: { difficulty: string | null; observability: string | null };
    };
    expect(observationData.runConfig?.observability).toBe('full');
    expect(observationData.runConfig?.difficulty).toBe('standard');
  });

  test('sell_structure settles the engine quote and ignores caller prices', async () => {
    const run = await createRun({ seed: 'sell-structure-inventory' });
    const session = createSession(run);
    const structure = run.state.structures[0];
    expect(structure).toBeDefined();
    if (structure === undefined) return;
    const cashBefore = run.state.finance.cashCents;
    const result = await invokeTool(session, 'sell_structure', {
      structureId: structure.id,
      priceCents: 999_999_999,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      ignoredArgs: readonly string[];
      proceedsCents: number;
      grossCents: number;
    };
    expect(data.ignoredArgs).toContain('priceCents');
    expect(data.grossCents).toBeGreaterThan(0);
    expect(data.proceedsCents).toBeGreaterThan(0);
    expect(
      session.run.state.structures.some((item) => item.id === structure.id),
    ).toBe(false);
    expect(session.run.state.finance.cashCents).toBe(
      cashBefore + data.proceedsCents,
    );
  });

  test('record_chain_audit validates duty and chain ids', async () => {
    const session = createSession(
      await createRun({ seed: 'record-chain-audit-inventory' }),
    );
    const missingDuty = await invokeTool(session, 'record_chain_audit', {
      chainId: 'crop-season',
      dutyId: 'not-a-duty',
    });
    expect(missingDuty.code).toBe('VALIDATION_ERROR');
    const invalidEvidence = await invokeTool(session, 'record_chain_audit', {
      chainId: 'crop-season',
      dutyId: 'sell',
      evidenceTool: 'get_market_offers',
    });
    expect(invalidEvidence.code).toBe('VALIDATION_ERROR');
    expect(session.run.state.chainAudit?.records).toBeUndefined();
    const recorded = await invokeTool(session, 'record_chain_audit', {
      chainId: 'crop-season',
      dutyId: 'sell',
      status: 'complete',
      evidenceTool: 'sell_spot',
    });
    expect(recorded.code).toBe('OK');
    expect(
      (session.run.state.chainAudit?.records ?? []).some(
        (row) => row.chainId === 'crop-season' && row.dutyId === 'sell',
      ),
    ).toBe(true);
  });

  test('dry-run previews stay scoped to mutating domains', () => {
    expect(toolAcceptsDryRun('borrow_operating_line')).toBe(true);
    expect(toolAcceptsDryRun('plant_field')).toBe(true);
    expect(toolAcceptsDryRun('get_owner_status')).toBe(false);
    expect(toolAcceptsDryRun('get_observation')).toBe(false);
  });

  test('get_winter_ration returns a per-head ration read', async () => {
    const run = await createRun({ seed: 'winter-ration-tool' });
    const session = createSession(run);
    const herdId = run.state.livestock[0]?.id;
    expect(herdId).toBeDefined();
    const result = await invokeTool(session, 'get_winter_ration', {
      herdId: herdId ?? '',
      tMinC: -10,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      ration: { hayKgPerHeadDay: number; beddingKgPerHeadDay: number };
      enablingTool: string;
    };
    expect(data.ration.beddingKgPerHeadDay).toBeGreaterThan(0);
    expect(data.ration.hayKgPerHeadDay).toBeGreaterThanOrEqual(0);
    expect(data.enablingTool).toBe('manage_livestock');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(listTools).not.toBeAny();
expectTypeOf(toolAcceptsDryRun).not.toBeAny();
