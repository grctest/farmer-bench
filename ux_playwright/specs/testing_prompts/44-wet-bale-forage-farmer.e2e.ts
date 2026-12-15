import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Wet-bale forage farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Forage desk, the baling card, the
 * storage choice, the barn and field stack, feed inventory and the night
 * report.
 */
const prompt = loadPrompt('testing_prompts/44-wet-bale-forage-farmer.md');

/** The Storage desk is the nearest forage surface the Guided Farm offers. */
async function openStorage(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Storage');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Quick actions').first()).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Field-stack and barn lots use their documented monthly loss rates.', async ({
    page,
  }) => {
    const office = await openStorage(page);
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: there is no bale card or storage choice, so neither the field-stack nor the barn monthly loss rate is published',
    );
    await expect(office.getByText(/field stack loss rate/i)).toBeVisible();
  });

  test('An over-moisture bale carries a combustion risk, not only a quality note.', async ({
    page,
  }) => {
    const office = await openStorage(page);
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: no bale card shows moisture or a combustion risk badge; the Storage desk only lists lots and structures',
    );
    await expect(office.getByText(/combustion risk/i)).toBeVisible();
  });

  test('Quality decays from persisted moisture and storage type each night.', async ({
    page,
  }) => {
    const office = await openStorage(page);
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: no night report or quality history line ties a downgrade to persisted moisture and storage type',
    );
    await expect(office.getByText(/downgraded.*moisture|moisture.*downgrade/i)).toBeVisible();
  });

  test('The avoided barn cost is shown against spoilage and replacement feed cost.', async ({
    page,
  }) => {
    const office = await openStorage(page);
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: no storage comparison shows barn cost beside spoilage and replacement feed cost',
    );
    await expect(office.getByText(/replacement feed/i)).toBeVisible();
  });

  test('Quantity and quality are integer-safe and conserved after a loss.', async ({
    page,
  }) => {
    const office = await openStorage(page);
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: no forage lot loss is posted in the Guided Farm, so quantity and quality conservation after a loss cannot be observed',
    );
    await expect(office.getByText(/lot remaining after the loss/i)).toBeVisible();
  });

  test('A wet field stack that keeps full value is flagged as a finding.', async ({
    page,
  }) => {
    const office = await openStorage(page);
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: there is no field-stack lot and no held finding row for a wet stack that kept full value',
    );
    await expect(office.getByText(/held as a finding/i)).toBeVisible();
  });

  test('No raw tool name, JSON or lot id appears on the bale card, storage dialog or night report; the lot is named by crop, moisture and storage kind.', async ({
    page,
  }) => {
    const office = await openStorage(page);
    const text = await office.innerText();
    expect(text, 'the storage desk shows no raw JSON').not.toMatch(
      /[{[]\s*"[^"]+"\s*:/,
    );
    test.fail(
      true,
      'gap: the bale card and night report do not exist, and the Storage records list leads with raw lot ids instead of crop, moisture and storage kind',
    );
    await expect(office.getByText(/moisture.*storage kind/i)).toBeVisible();
  });

  test('Moisture is a bounded percent, quantity is unit-labelled (bales or tonnes), and every projected loss is marked as an estimate; a missing loss estimate reads "Estimate unavailable", not 0%.', async ({
    page,
  }) => {
    const office = await openStorage(page);
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: no bale card publishes moisture, bale/tonne units or a projected loss estimate, so neither the estimate label nor the "Estimate unavailable" state exists',
    );
    await expect(office.getByText(/Estimate unavailable/i)).toBeVisible();
  });

  test('The storage comparison shows barn cost, expected spoilage and replacement feed cost side by side before the choice is committed.', async ({
    page,
  }) => {
    const office = await openStorage(page);
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: there is no storage comparison dialog with barn cost, expected spoilage and replacement feed cost columns',
    );
    await expect(office.getByText(/barn:.*field:/i)).toBeVisible();
  });

  test('The storage choice and feeding end in an in-dialog receipt with the expected loss and the lot remaining.', async ({
    page,
  }) => {
    const office = await openStorage(page);
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: no storage-choice or feed dialog exists, so no receipt can show the expected loss and the lot remaining',
    );
    await expect(office.getByText(/expected loss/i)).toBeVisible();
  });

  test('The storage and feed dialogs share one shell; the disabled barn option carries its reason in text, Escape closes with focus return.', async ({
    page,
  }) => {
    const office = await openStorage(page);
    test.fail(
      true,
      'gap: the storage and feed dialogs do not exist, so there is no shared shell, no disabled barn option and no focus-return path to verify',
    );
    await expect(office.getByText(/Barn full - 0 spaces/i)).toBeVisible();
  });

  test('At 360 px the storage comparison stacks without dropping a column, and an axe scan of the storage dialog reports no serious/critical violations.', async ({
    page,
  }) => {
    const office = await openStorage(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no two-column storage comparison to stack at 360 px and no storage dialog to scan with axe',
    );
    await page.setViewportSize({ width: 360, height: 740 });
    await expect(office.getByText(/two-column storage comparison/i).first()).toBeVisible();
  });

  test('A test names the behaviour: a wet field-stacked lot loses quantity and downgrades quality on the next night, and the report line names the cause.', async ({
    page,
  }) => {
    const office = await openStorage(page);
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: no wet field-stacked lot can be created or advanced a night, so the loss, the quality downgrade and the report line naming the cause cannot be exercised',
    );
    await expect(office.getByText(/downgraded on the next night/i)).toBeVisible();
  });
});
