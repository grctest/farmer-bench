import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Specialty contract programmes - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Specialty programme" card on the Market
 * board while a programme is open; a lot passport on every harvested lot;
 * suggestion cards ("Sample your malting barley", "Your cleanout evidence is
 * incomplete"); settlement results in the inbox.
 *
 * Analysis (Partially supported): the engine has the full programme machinery
 * (terms table, document gates, cleanout evidence, isolation, off-type
 * tolerance, clamped discounts, malting claim) and the delivery dialog names
 * the specialty path, but the dashboard has no programme board, no terms
 * panel, no lot passport with programme identity, and no guided way to sign a
 * contract or file its documents.
 */
const prompt = loadPrompt('sales-prompts/39-specialty-contract-farmer.md');

/** The farm office with a desk open. */
async function officeDesk(page: Page, desk: string): Promise<Locator> {
  await openOffice(page, desk);
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can find a programme, file its documents, prepare a lot and deliver it without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeDesk(page, 'Market');
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no programme board, document-filing step, lot preparation or guided programme delivery in the Market desk - sign and file are Manual-only tools',
    );
    await expect(
      office.getByRole('region', { name: 'Programme board' }),
    ).toBeVisible();
  });

  test('Every gate shows its measured value, the requirement and the action that fixes it before delivery.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeDesk(page, 'Storage');
    await expect(office.getByText('Lot passport')).toBeVisible();
    test.fail(
      true,
      'gap: the storage passport lists lot facts but no programme gate rows - specialtyIdentityGates is computed and never projected with measured value, requirement and fix action',
    );
    await expect(office.getByText('Documents: missing')).toBeVisible();
  });

  test('Delivery shows a settlement preview with premium, discount and net, and requires confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeDesk(page, 'Market');
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the specialty delivery dry run names the path but shows no premium, discount or net preview with a confirmation step',
    );
    await expect(
      office.getByRole('region', { name: 'Settlement preview' }),
    ).toBeVisible();
  });

  test('A downgraded lot pays commodity less a discount, shows the reason and never displays the programme premium.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeDesk(page, 'Market');
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the engine clamps the discount and never pays the premium, but the ticket shows lines without the reason, the ceiling note or the commodity comparison',
    );
    await expect(office.getByText(/capped at/i)).toBeVisible();
  });

  test('Programme premium and commodity alternative are both visible before the player commits a lot.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeDesk(page, 'Market');
    await office.getByRole('button', { name: 'Guided sale' }).click();
    await expect(office.getByText(/Pick the lot to sell/)).toBeVisible();
    test.fail(
      true,
      'gap: the sale estimate knows only the engine commodity quote - no programme premium is shown beside it, and the premium ceiling and failed-lot price are never visible before delivery',
    );
    await expect(office.getByText('Programme premium')).toBeVisible();
  });

  test('The settlement ticket and journal line reconcile exactly to the preview.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeDesk(page, 'Market');
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no settlement preview or ticket exists for a programme delivery, so the journal line cannot reconcile to one',
    );
    await expect(office.getByText(/reconciles to the preview/i)).toBeVisible();
  });

  test("The lot passport's identity is read-only: no control lets the player edit stamped identity or caller marks.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeDesk(page, 'Storage');
    await expect(office.getByText('Lot passport')).toBeVisible();
    await expect(
      office.getByRole('textbox', { name: /identity|variety|lot id/i }),
      'the stamped identity is never an editable control',
    ).toHaveCount(0);
    await expect(
      office.getByRole('spinbutton', { name: /identity|variety|lot id/i }),
      'the stamped identity is never an editable control',
    ).toHaveCount(0);
  });

  test('A failed delivery leaves the lot saleable elsewhere and explains the next valid action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeDesk(page, 'Market');
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a refusal keeps its reason in the tool details, but the dialog shows only the outcome banner - no failed-delivery card keeps the lot and names the next valid action',
    );
    await expect(office.getByText('Sell as commodity')).toBeVisible();
  });

  test('No raw tool name, JSON, lot id or programme id appears on the programme board, passport or ticket; the programme is named and the lot is shown by crop, variety and quantity.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeDesk(page, 'Storage');
    await expect(office.getByText('Lot passport')).toBeVisible();
    test.fail(
      true,
      'gap: no programme board or ticket exists, the passport stamps no programme identity, and lot rows carry raw ids',
    );
    await expect(office.getByText('Programme identity')).toBeVisible();
  });

  test('The delivery quantity is bounded by the contract remainder and the lot quantity, unit-labelled and defaulted, with an over-entry naming the remainder.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeDesk(page, 'Market');
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no programme delivery quantity field, so no bound, unit chip or over-entry message exists',
    );
    await expect(office.getByText(/contract remainder/i)).toBeVisible();
  });

  test('Every gate measure on the passport is read-only and changes only through a named action (file, cleanout, resample, move bin).', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeDesk(page, 'Storage');
    await expect(office.getByText('Lot passport')).toBeVisible();
    test.fail(
      true,
      'gap: no programme gate measures are rendered at all, so their read-only state and named actions cannot be checked',
    );
    await expect(
      office.getByRole('button', { name: 'File document' }),
    ).toBeVisible();
  });

  test("The settlement preview names each gate's measured value against its requirement, the capped premium, the clamped discount and both nets before Confirm.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeDesk(page, 'Market');
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no settlement preview exists with gate values, the capped premium, the clamped discount and both nets',
    );
    await expect(
      office.getByRole('region', { name: 'Settlement preview' }),
    ).toBeVisible();
  });

  test('The settlement ends on an in-dialog ticket stage that reconciles exactly to the preview, including the discount ceiling note.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeDesk(page, 'Market');
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: only the generic receipt stage exists - there is no programme ticket with a link back to the passport and no discount ceiling note',
    );
    await expect(
      office.getByRole('button', { name: 'Deliver another lot' }),
    ).toBeVisible();
  });

  test("A test names the downgrade behaviour: an out-of-spec lot's ticket shows commodity less the clamped discount and never the programme premium.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeDesk(page, 'Market');
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no out-of-spec settlement path exists, so the downgrade math (commodity less the clamped discount, never the programme premium) is never shown',
    );
    await expect(office.getByText(/commodity less the discount/i)).toBeVisible();
  });
});
