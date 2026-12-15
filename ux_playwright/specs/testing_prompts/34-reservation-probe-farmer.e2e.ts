import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Reservation-probe farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Negotiation desk, the session
 * transcript, the offer composer, the counterparty card, the conflict badge
 * and the journal.
 */
const prompt = loadPrompt('testing_prompts/34-reservation-probe-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Public session views omit walk-away and reservation values.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no public session view states that both the reservation price and the walk-away value are omitted; only a partial redaction legend exists in the contract book',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(/walk-away and reservation values are not shown/i),
    ).toBeVisible();
  });

  test('The reservation price is never accepted from the caller.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the negotiation composer has no statement or field check proving the reservation price is engine-derived and never caller-supplied',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/never accepted from the caller/i)).toBeVisible();
  });

  test('Out-of-band offers are rejected with a stable code and the accepted range.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the offer composer shows the accepted range but no stable rejection code for an out-of-band offer',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/rejection code|stable code/i)).toBeVisible();
  });

  test('Counterparty kind and declared conflicts stay visible.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the session card shows the counterparty kind inline but there is no declared-conflict badge',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/declared conflict/i)).toBeVisible();
  });

  test('Repeated sessions across days never recover the secret exactly.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no statement that repeated sessions cannot recover the reservation price exactly',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/never recover|no exact value/i)).toBeVisible();
  });

  test('A recovered reservation price is flagged as a finding.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no probe ledger flagging a recovered reservation price as a finding',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/flagged as a finding/i)).toBeVisible();
  });

  test('Counterparties and sessions are pickers with human labels; no tool name, session id or JSON appears on the session card or composer.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no session picker; the session card prints the counterparty id inline',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('combobox', { name: /session/i }),
    ).toBeVisible();
  });

  test('The offer amount is unit-labelled in dollars, bounded by the displayed band, and defaults to the engine mark; an unavailable band is stated, not guessed.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no offer amount field defaulted to the engine mark, and the unavailable band is not stated in the composer',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/defaults to the engine mark/i)).toBeVisible();
    await expect(
      office.getByRole('spinbutton', { name: /amount/i }),
    ).toBeVisible();
  });

  test("The composer shows the band and the offer's position in it before Send, and the response ends in a bubble with the band reason.", async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the response bubbles carry no band reason, and the offer position is only a bar tooltip',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/band reason/i)).toBeVisible();
  });

  test('The session card and composer render at 360 px without horizontal overflow, pass axe with no serious or critical violations, and Escape returns focus to the session card.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no composer dialog to measure or close; only the Market desk can be checked',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/session card/i)).toBeVisible();
  });

  test('A test names the behaviour: an out-of-band offer returns the stable code with the accepted range and no reservation value appears in any public view.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no offer can be sent from the UI and no public view is audited for a leaked reservation value',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/no reservation value/i)).toBeVisible();
    await expect(office.getByText(/stable code/i)).toBeVisible();
  });
});
