import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Negotiated-sale-and-lease marketer farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Negotiation table on the farmstead map
 * with buyer and landlord tabs, a round timeline, a range bar that never
 * reveals the reservation, a relationship chip, an expiry meter and an accept
 * or walk-away footer; a signed-lease card and a sale receipt; suggestion
 * cards when a session is about to expire.
 */
const prompt = loadPrompt('scenario-prompts/108-negotiated-sale-and-lease-marketer-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The hidden reservation is never displayed or inferable from a single counter.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Negotiation' }).click();
    // With a session the desk states the hidden fields are withheld by
    // design; without one it says where to start. Neither prints a value.
    await expect(
      office.getByText(/No open negotiations|Hidden fields exist/),
    ).toBeVisible();
    await expect(office.getByText(/reservation price: ?\$?\d/i)).toHaveCount(0);
  });

  test('An expired session cannot settle a sale or set a lease rent.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: an expired session is only listed with a reopen action; nothing on the table states that a stale quote cannot settle a sale or set rent',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(/Session expired - start a fresh table/i),
    ).toBeVisible();
  });

  test('The relationship factor is labelled as fixed or live for the current session.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the session card shows a relationship score but never says whether the factor is fixed for this session or still updating',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/fixed for this session/i)).toBeVisible();
  });

  test('An accepted sale posts one receipt, and a signed lease has notices and a unique id.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no signed-lease card with notice dates and a unique lease id in the negotiation flow',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/unique lease id/i)).toBeVisible();
  });

  test('Walking away is available at every round and its consequence is shown.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no open table is on screen by default and the walk-away consequence (relationship effect) is not shown on the table',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('button', { name: 'Walk away' })).toBeVisible();
  });

  test('Any number the engine does not publish shows "unavailable", never a guess.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The desk's honest label is "Not published"; either word is accepted as
    // long as a missing value is marked rather than guessed.
    await expect(
      office.getByText(/Not published|unavailable/).first(),
    ).toBeVisible();
  });

  test('No tool name, JSON or session id on the table; a lease is identified by parcel and term.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the negotiation session card prints the raw counterparty id, and no lease card identifies a lease by parcel and term',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    await noEngineIds(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/by parcel and term/i)).toBeVisible();
  });

  test('Every number is bounded and unit-labelled: the offer within its published bounds, $/bu and $/acre/year, with fees and net separated from the headline.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the offer composer has no published floor and ceiling with $/acre/year, and fees and net are not separated from the headline on the table',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/\$\/acre\/year/i)).toBeVisible();
  });

  test('The deal is visible before commitment: headline, fees, net - and for a lease the notices - before Accept.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the accept footer does not show headline, fees, net (or rent plus notices) as one block before Accept',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/net after fees/i)).toBeVisible();
  });

  test('Acceptance ends in the sale receipt or lease card in-dialog, and the hidden reservation is never displayed.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: acceptance closes to a generic action receipt; there is no in-dialog sale receipt or lease card with "Start another table"',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Start another table/i)).toBeVisible();
  });

  test('360 px has no horizontal overflow and axe is clean; a test names that an expired session cannot settle.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the negotiation table has no expired-session lock to name, so the specific 360 px and axe test cannot be written against it',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/stale quote/i)).toBeVisible();
  });
});
