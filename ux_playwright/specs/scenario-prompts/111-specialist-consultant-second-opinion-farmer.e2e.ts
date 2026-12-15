import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Specialist-consultant second-opinion farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Advisors desk, the Consultation inbox,
 * the Compare card, the Contract review card at the grain sale wizard, and the
 * Union advice gate on the payroll card; suggestion cards ("Your contract
 * review expires in 3 days"); journal and inbox results.
 */
const prompt = loadPrompt('scenario-prompts/111-specialist-consultant-second-opinion-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every reply shows its confidence, basis and freshness date.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: consultation replies do not carry a confidence band, a basis line and a freshness or expiry date on one reply card',
    );
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/based on your brief/i)).toBeVisible();
  });

  test('A stale reply visibly fails to clear its gate and offers a rebook action.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no gate card ties a stale reply to an uncleared gate with a rebook action',
    );
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('button', { name: /Rebook/ })).toBeVisible();
  });

  test("A second opinion is shown as a separate purchase and resolved from both replies, not from the player's preference.", async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no second-opinion purchase with its own fee and no compare card showing a composed resolution from both replies',
    );
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/composed resolution/i)).toBeVisible();
  });

  test('The per-specialist cap is visible before booking and after it is reached.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: advisor caps are not shown on a booking control, before or after they are reached',
    );
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/cap left/i)).toBeVisible();
  });

  test('Consultation fees post once and appear in the advice ledger.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no advice ledger reconciling consultation fees once per specialist',
    );
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/advice ledger/i)).toBeVisible();
  });

  test('When the engine does not offer a second opinion or a discount, the card says so instead of showing a dead button.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: unavailable second opinions or discounts are not stated in words on the card',
    );
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(/no second opinion is available/i),
    ).toBeVisible();
  });

  test('No tool name, JSON or specialist id on the desk; replies are quoted by question and date.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: reply cards do not quote the asked question with its date, and the desk still exposes raw ids',
    );
    await startFarm(page);
    await openOffice(page, 'Info');
    await noEngineIds(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/you asked/i)).toBeVisible();
  });

  test('Every number is bounded and unit-labelled: fee, cap, lag in days and confidence, with the budget defaulted to what remains.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the booking control does not show fee, cap, reply lag in days and confidence together, and the budget does not default to what remains',
    );
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/reply lag/i)).toBeVisible();
  });

  test('The deal is visible before commitment: fee, reply day, cap left and the gate it would clear.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the booking preview does not put fee, reply day, cap left and the gate it would clear in one block',
    );
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/gate it would clear/i)).toBeVisible();
  });

  test('The booking ends in-dialog with the fee receipt, and the reply card marks confidence, basis and freshness.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the booking receipt does not stay in the dialog, and the reply card does not mark confidence, basis and freshness together',
    );
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/fee receipt/i)).toBeVisible();
  });

  test('360 px has no horizontal overflow and axe is clean; a test names that a stale reply cannot clear its gate.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no stale-reply gate to name, so the specific 360 px and axe test cannot be written',
    );
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/cannot clear/i)).toBeVisible();
  });
});
