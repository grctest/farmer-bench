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
      'gap: there is no specialty programme card with its document checklist, seed SKUs and delivery dates before signing',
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
      'gap: no contract card carries its own delivery dates; specialty deliveries are absent from the shared deadline feed and from the card',
    );
    await expect(office.getByText(/delivery date/i).first()).toBeVisible();
  });

  test('The refuge requirement blocks a short seed order with the exact acres needed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop desk')).toBeVisible();
    test.fail(
      true,
      'gap: no seed-order control checks refuge, so a short order is never blocked with the exact acres needed',
    );
    await expect(office.getByText(/refuge acres/i)).toBeVisible();
  });

  test('The seed lot identity, not a typed attestation, is used at planting.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crop desk')).toBeVisible();
    test.fail(
      true,
      'gap: the planting flow never binds a seed lot identity, and no attestation-vs-record distinction is shown',
    );
    await expect(office.getByText(/seed lot identity/i)).toBeVisible();
  });

  test('Sprayer cleanout evidence is required when hygiene applies.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Sprayer care')).toBeVisible();
    test.fail(
      true,
      'gap: sprayer care shows hygiene state but no cleanout evidence is required before a spray or seed operation',
    );
    await expect(office.getByText(/cleanout evidence/i)).toBeVisible();
  });

  test('Identity gates show their evidence source and never accept a typed pass.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Program records')).toBeVisible();
    test.fail(
      true,
      'gap: no identity gate row exists with an evidence source; a gate can therefore neither show "from record" nor refuse a typed pass',
    );
    await expect(office.getByText(/gate evidence/i)).toBeVisible();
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
      'gap: there is no specialty settlement ticket, so premium, failed-lot discount and feed fallback are never separated',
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
      'gap: there is no season view that reconciles the premium against every cost line of the identity chain',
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
      'gap: no identity gate exists, so a pass from a typed attestation versus a recorded value cannot be distinguished or named',
    );
    await expect(office.getByText(/typed attestation/i)).toBeVisible();
  });
});
