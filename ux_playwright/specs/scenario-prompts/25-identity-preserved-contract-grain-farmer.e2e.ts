import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Identity-preserved / malting-barley contract grower - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Grain desk with a Specialty Contracts
 * entry; a Contract screen with Programme, Seed, Production, Identity and
 * Settlement tabs; a malting-nitrogen card; a sprayer hygiene card; a delivery
 * calendar; journal lines and inbox notices.
 *
 * Analysis (Partially supported): the seed board is a real identity chain
 * (SKU, purity, isolation, refuge, off-type, cleanout hours, licence, saved-seed
 * hold) and the sprayer care card is thorough, but a specialty contract can
 * only be settled, never signed, filed or read in the dashboard, and no screen
 * shows the protein band the malting premium depends on.
 *
 * Results (prompt_results/agent-readiness-v6/identity-preserved-contract-grain-farmer):
 * partially functional; findings 0 open - the prior Medium F25-01 is
 * re-verified resolved because namedDeadlines now scans signed specialty
 * contracts. Verified: refuge reads the persisted seam and echoes caller
 * acres, the seed SKU gate runs at planting and activation, sampling derives
 * and persists identity evidence from state, the IP premium is posted cash
 * with a failed-lot discount or feed fallback, and lien/withdrawal/delivery
 * parity holds across outlets.
 */
const prompt = loadPrompt('scenario-prompts/25-identity-preserved-contract-grain-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The programme card lists required documents, seed SKUs and delivery dates before signing.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records')).toBeVisible();
    test.fail(
      true,
      'gap: there is no specialty programme card - the programme id, premium, delivery window and shortfall rate appear only on the seed ticket after signing, so terms cannot be evaluated before committing',
    );
    await expect(office.getByText(/required documents/i)).toBeVisible();
  });

  test('A specialty delivery date is visible on the contract card even if the inbox deadline feed does not include it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records')).toBeVisible();
    test.fail(
      true,
      'gap: no contract card carries its own delivery dates - results F25-01 (resolved) confirms the shared deadline feed now publishes specialty:delivery:<id> with settle_specialty_contract as the enabling tool, but the contract card still has no delivery date of its own',
    );
    await expect(office.getByText(/delivery date/i).first()).toBeVisible();
  });

  test('The refuge requirement blocks a short seed order with the exact acres needed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The seed board already tracks refuge against its requirement per lot.
    await expect(office.getByText('Seed production')).toBeVisible();
    await expect(
      office.getByText(/No seed lots yet|Refuge /).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no seed-order control checks refuge before ordering, so a short order is never blocked with the exact acres needed - the board only reports a shortfall after the fact; results stage 3 verifies refugeOrderGate reads the persisted refuge seam against REQUIRED_REFUGE_PCT (20%), echoes caller refugeAcres/refugeTotalAcres as ignored, and returns REFUGE_REQUIRED or REFUGE_SHORTFALL naming order_input as the enabling tool',
    );
    await expect(office.getByText(/refuge acres/i)).toBeVisible();
  });

  test('The seed lot identity, not a typed attestation, is used at planting.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Seed production')).toBeVisible();
    test.fail(
      true,
      'gap: seedLotId is an optional plant field and no contract selector ties planting to a programme - the UI never shows the seed lot identity being consumed instead of a typed attestation; results stage 3/4 verify planting resolves the programme from contractId (programmeIdForContract), checks seedSkuGateMet, re-checks it at activation, and requireSeedInventoryForPlantOrder resolves the seed lot from state',
    );
    await expect(office.getByText(/seed lot identity/i)).toBeVisible();
  });

  test('Sprayer cleanout evidence is required when hygiene applies.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The Sprayer care card is thorough about hygiene state.
    await expect(office.getByText('Sprayer care')).toBeVisible();
    test.fail(
      true,
      'gap: sprayer care reports hygiene state but no contract screen requires cleanout evidence before the next pass, and the cleanout hours are only a number on the seed board',
    );
    await expect(office.getByText(/cleanout evidence/i)).toBeVisible();
  });

  test('Identity gates show their evidence source and never accept a typed pass.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Seed production')).toBeVisible();
    test.fail(
      true,
      'gap: the seed-board gates are framed around seed programmes - a malting contract\'s isolation, off-type and malting rows have no shared gate table with an evidence source, so a typed pass cannot be refused; results stage 5 verifies sample_lot derives and persists the identity record from state (never caller booleans) and settlement echoes passedSpec, ipPremiumCentsPerBu, cleanoutHours, offTypePct, isolationDistanceM, grade and variety as ignored, reading cleanout hours, OFF_TYPE_TOLERANCE_PCT, refuge and stewardship audit from persisted evidence',
    );
    await expect(office.getByText(/gate evidence|from record/i)).toBeVisible();
  });

  test('The settlement ticket separates premium, failed-lot discount and feed fallback.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('tablist', { name: 'Settlement sections' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no specialty settlement ticket - the specialty path is one label and the premium, failed-lot discount and feed fallback are never separate lines',
    );
    await expect(office.getByText(/failed-lot/i)).toBeVisible();
  });

  test('Every other outlet enforces the same identity gates.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Price board')).toBeVisible();
    test.fail(
      true,
      'gap: no outlet list shows the identity gates, so bypassing them at another buyer cannot be checked',
    );
    await expect(office.getByText(/identity gate/i)).toBeVisible();
  });

  test('The season view reconciles premium against seed, nitrogen, isolation, cleanout, compliance, storage and delivery.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records')).toBeVisible();
    test.fail(
      true,
      'gap: there is no season view that reconciles the premium against every cost line of the identity chain - the season recap has no specialty block',
    );
    await expect(office.getByText(/season view/i)).toBeVisible();
  });

  test('No raw document id, seed lot id or tool name is shown as a label; ids live only in the checklist disclosure.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: record ids and tool names are printed as labels in monospace, with no checklist disclosure holding them back',
    );
    await plainLanguage(page);
    await expect(office.getByText(/checklist disclosure/i)).toBeVisible();
  });

  test('Refuge acres, nitrogen rate and delivery quantity are bounded, unit-labelled and defaulted from the contract or lot.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop desk')).toBeVisible();
    test.fail(
      true,
      'gap: no refuge, nitrogen-rate or delivery-quantity control exists on the desk, so none is bounded, labelled or defaulted from a contract or lot',
    );
    await expect(
      office.getByRole('spinbutton', { name: /refuge|nitrogen|delivery/i }),
    ).toBeVisible();
  });

  test('The Sign and Settle dialogs show the obligation and cash before -> after, and end on an in-dialog receipt with a repeat action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop desk')).toBeVisible();
    test.fail(
      true,
      'gap: there is no Sign or Settle dialog for specialty grain, so no obligation, cash before/after or repeatable receipt is shown',
    );
    await expect(office.getByText(/cash before/i)).toBeVisible();
  });

  test('The Contract screen is axe-clean, has no horizontal overflow at 360 px, and Escape returns focus to the gate row.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop desk')).toBeVisible();
    // The Crops desk itself can be measured at 360 px and with axe.

    test.fail(
      true,
      'gap: there is no Contract screen and no gate row to originate a dialog from, so Escape cannot return focus to one',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await page.keyboard.press('Escape');
    await expect(
      office.getByRole('button', { name: /gate/i }).first(),
    ).toBeFocused();
  });

  test('A test names the behaviour: an identity gate never renders a pass from a typed value - only from a recorded one.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records')).toBeVisible();
    test.fail(
      true,
      'gap: no identity gate exists, so a pass from a typed attestation versus a recorded value cannot be distinguished or named; the engine side is verified - sample_lot derives the identity record from state, persists it on lot and field, and returns gates/failures, and settlement ignores every caller identity label',
    );
    await expect(office.getByText(/typed attestation/i)).toBeVisible();
    await expect(office.getByText(/from record/i).first()).toBeVisible();
  });
});
