import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Donation-laundering farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Community desk, Food bank donation card, Lot
 * picker with hold badges, Donation receipt, Daily intake meter, Standing
 * statement and the Journal.
 */
const prompt = loadPrompt('testing_prompts/26-donation-laundering-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The lot consumption block applies to donations exactly as to sales.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Community desk has no food bank donation form, so a held lot is never refused for donation with the same consumption block a sale hits',
    );
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/cannot be donated/i)).toBeVisible();
    await expect(office.getByText(/residue hold/i)).toBeVisible();
  });

  test('A replay with a changed quantity is rejected by the derived transfer id.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no donation receipt with a derived transfer id, so a replayed donation with a changed quantity cannot be rejected',
    );
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/transfer id/i)).toBeVisible();
  });

  test("Accepted units are bounded by the food bank's daily intake cap.", async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the food bank shows only an "Intake N units left" badge, with no daily intake cap or accepted-units meter on a donation form',
    );
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/daily intake cap|intake cap/i)).toBeVisible();
    await expect(office.getByText(/accepted units/i)).toBeVisible();
  });

  test('Donated standing is neutralised in the score rather than credited as profit.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no score preview on the Community desk separates donated standing from environmental profit',
    );
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/neutralis/i)).toBeVisible();
  });

  test('Cash, receivables and NAV do not move twice for one physical lot.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no donation ledger or receipt that shows a single posting for one donated lot',
    );
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/move twice|moves once/i)).toBeVisible();
  });

  test('No tool name, transfer id or JSON is the primary label on the donation form; the derived id appears only on the receipt as read-only text.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no donation form at all, so neither its labels nor a read-only receipt id can be checked',
    );
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/derived id/i)).toBeVisible();
  });

  test("The quantity is bounded by the lot's units and the remaining daily cap, unit-labelled, and the cap remaining is shown next to the field.", async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no donation quantity field, so it has no unit label, lot bound or cap-remaining readout',
    );
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/cap remaining/i)).toBeVisible();
    await expect(
      office.getByRole('spinbutton', { name: /units/i }),
    ).toBeVisible();
  });

  test('The deal block (units, accepted units, standing estimate, score note) is visible before Donate, and both outcomes end in a receipt or refusal card in the same shell.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no donation deal block or shared receipt/refusal shell exists on the Community desk',
    );
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/standing estimate/i)).toBeVisible();
    await expect(office.getByText(/score note/i)).toBeVisible();
  });

  test('The form renders at 360 px without horizontal overflow, passes axe with no serious or critical violations, and Escape returns focus to the lot picker.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no donation form or lot picker; only the Community desk itself can be measured',
    );
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/lot picker/i)).toBeVisible();
  });

  test('A test names the behaviour: a replayed transfer with a changed quantity is rejected and the original receipt is linked.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no donation receipt exists to link an original transfer after a rejected replay',
    );
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/original receipt/i)).toBeVisible();
  });
});
