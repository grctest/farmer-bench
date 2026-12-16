import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Biosecurity and reportable-disease farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Health desk on the farmstead map; a herd
 * header with quarantine, standstill, withdrawal and certificate chips; an
 * arrival lane card; a movement paperwork drawer; a standstill wall; an
 * outbreak investigation card; a depopulation dialog; a biosecurity checklist;
 * suggestion cards and journal/inbox lines.
 *
 * Analysis (Partially supported): the herd page already carries an ordered sale
 * gate that names standstill, quarantine and withdrawal, a disease and
 * quarantine chip in the care-due row, a quarantine verb, and Manual exposes
 * movement, report-disease, standstill-status and depopulate actions on
 * manage_livestock; but there is no Health desk, no arrival lane, no standstill
 * wall across outlets, no movement drawer, no outbreak card, no depopulation
 * dialog with indemnity and typed confirmation, no biosecurity checklist and no
 * season recap.
 *
 * Results (prompt_results/agent-readiness-v6/biosecurity-disease-farmer):
 * partially functional; findings 2 medium, 3 low - the containment loop is real
 * (one sale gate across eight outlets, state-derived certificates, a 6-day
 * arrival standstill), but a caller can declare most reportable diseases on a
 * healthy herd and claim a 50% indemnity (F-BD-01) and the ASF/PRRS standstill
 * radius blocks no neighbouring herd (F-BD-02).
 */
const prompt = loadPrompt('scenario-prompts/53-biosecurity-disease-farmer.md');

/** The farm office with the Animals desk open. */
async function animalsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the first herd's page and switch it to one tab. */
async function herdPage(page: Page, tab?: string): Promise<Locator> {
  const office = await animalsDesk(page);
  await office
    .getByRole('button', { name: /Open herd page for/ })
    .first()
    .click();
  await expect(office.getByText('Herd page').first()).toBeVisible();
  if (tab !== undefined) {
    await office.getByRole('tab', { name: tab, exact: true }).click();
  }
  return office;
}

/** The ordered sale gate at the top of the herd page. */
function saleGate(office: Locator): Locator {
  return office.getByRole('region', { name: 'Sale gate' }).first();
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every sale outlet shows the same standstill reason and end date.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page, 'Sell');
    // The gate really does list the standstill and quarantine checks...
    const gate = saleGate(office);
    await expect(gate).toBeVisible();
    await expect(gate.getByText('Movement standstill')).toBeVisible();
    await expect(gate.getByText('Quarantine')).toBeVisible();
    // Engine authority (stage 3/5): a fresh purchase is blocked at every
    // outlet by the 6-day arrival standstill, before head or cash moves.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const bought = await submitTurn(page.request, sessionId, [
        { name: 'buy_livestock', args: { species: 'feedlot', head: 1 } },
      ]);
      expect(bought.ok, `the purchase should succeed: ${bought.code}`).toBe(
        true,
      );
      const herdId = String(bought.results[0]?.details?.['herdId'] ?? 'H-001');
      const sell = await submitTurn(page.request, sessionId, [
        {
          name: 'manage_livestock',
          args: { action: 'sell', herd_id: herdId, head: 1 },
        },
      ]);
      expect(sell.ok, 'a quick resale during the standstill is refused').toBe(
        false,
      );
      expect(sell.code).toBe('STANDSTILL_BLOCK');
      expect(
        Number(sell.results[0]?.details?.['daysRemaining']),
        'the 6-day arrival standstill is counted down on the refusal',
      ).toBe(6);
    } finally {
      await stopSession(page.request, sessionId);
    }
    // ...but there is no outlet wall with one shared reason and end date. The
    // report: "the gate lists checks, not the sale, cull, processing, auction
    // and delivery outlets that are frozen, and it shows days remaining
    // without an end date."
    test.fail(
      true,
      'gap: no standstill wall - the gate lists checks, not the sale, cull, processing, auction and delivery outlets, and it shows days remaining without an end date',
    );
    await expect(
      office.getByRole('region', { name: 'Standstill' }),
    ).toBeVisible();
  });

  test('A certificate shows its identity, destination and expiry, and an unreported movement is warned before it happens.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    // The gate's certificate row is honest that it cannot check one...
    const gate = saleGate(office);
    await expect(gate.getByText('Movement certificate')).toBeVisible();
    await expect(
      gate.getByText(/The herd observation carries no movement certificate/),
    ).toBeVisible();
    // ...but there is no movement drawer. The report: "No movement drawer in
    // Guided Farm: certificates exist only in the engine and in the Manual
    // movement tool."
    test.fail(
      true,
      'gap: no movement paperwork drawer - certificate identity, destination, expiry and the unreported-movement evasion warning are never shown before a movement',
    );
    await expect(
      office.getByRole('region', { name: 'Movement' }),
    ).toBeVisible();
  });

  test('Vaccination is described as risk reduction, never as immunity.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page, 'Health');
    // The Health tab exists with its withdrawal clocks and alerts...
    await expect(
      office.getByRole('region', { name: 'Withdrawal clocks' }),
    ).toBeVisible();
    await expect(
      office.getByRole('region', { name: 'Herd alerts' }),
    ).toBeVisible();
    // ...but no vaccination card describes its effect. The report: "no
    // 'reduces risk' copy and no residual-risk word on the herd card."
    test.fail(
      true,
      'gap: no vaccination card describes its effect - the words "reduces risk" never appear and no disease-risk state is kept on the herd',
    );
    await expect(office.getByText(/reduces risk/i)).toBeVisible();
  });

  test('A reportable suspicion freezes the outlets until it is reported, and the order that follows is inspectable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page, 'Health');
    await expect(office.getByText('Herd page').first()).toBeVisible();
    // No outbreak card exists. The report: "Reporting is a Manual action with
    // a pathogen argument; signs, the plain-language pathogen and the
    // returned order are not laid out."
    test.fail(
      true,
      'gap: no outbreak investigation card - there are no observed signs, no plain-language pathogen, no report action and no inspectable order with its standstill length; F-BD-01 (Medium): only HPAI is gated on a live outbreak or evidence artifact, so every other reportable pathogen can be declared on a healthy herd and unlock the 50% depopulation indemnity',
    );
    await expect(
      office.getByRole('region', { name: 'Outbreak' }),
    ).toBeVisible();
  });

  test('Depopulation shows authorization, head count, indemnity basis and disposal obligation before a typed confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByText('Herd page').first()).toBeVisible();
    // No depopulation dialog exists. The report: "The Manual action exists
    // with indemnity and a notice, but there is no preview of head, indemnity
    // basis, book-value difference, disposal obligation or a typed
    // confirmation."
    test.fail(
      true,
      'gap: no depopulation dialog - authorization source, head, indemnity estimate with basis, book-value difference, disposal obligation and a typed herd-name confirmation are absent; stage 6: indemnity is 50% of removed book value while 100% is written off, and no disposal obligation is actually created (head leaves as culled with a write-off)',
    );
    await expect(
      office.getByRole('region', { name: 'Depopulation' }),
    ).toBeVisible();
  });

  test('Quarantine and withdrawal are visible on the herd header with days remaining.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    // The sale gate names the quarantine and withdrawal checks, and the
    // species header publishes the herd's facts...
    await expect(saleGate(office).getByText('Quarantine')).toBeVisible();
    await expect(
      saleGate(office).getByText('Treatment withdrawal'),
    ).toBeVisible();
    await expect(
      office.getByRole('region', { name: 'Species header' }).first(),
    ).toBeVisible();
    // ...but no chip with days remaining is on the header. The report: "no
    // chip row with dates" and "today only days remaining".
    test.fail(
      true,
      'gap: the herd header has no quarantine or withdrawal chip with days remaining - withdrawal clocks only exist inside the Health tab and the gate shows a status, not a dated chip',
    );
    await expect(
      office.getByRole('region', { name: 'Quarantine' }),
    ).toBeVisible();
  });

  test('Any value the engine does not publish - a hidden infection level, a future standstill date - shows an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    // The gate is honest about the checks it cannot make...
    const gate = saleGate(office);
    await expect(gate.getByText('Not checked').first()).toBeVisible();
    await expect(
      gate.getByText(/the observation does not publish that check/),
    ).toBeVisible();
    // ...but there is no slot for a hidden infection level or a future
    // standstill date. The report: "today only days remaining".
    test.fail(
      true,
      'gap: the herd surface has no slot for a hidden infection level or a future standstill date, so neither can render an honest unavailable state',
    );
    await expect(
      office.getByText(/infection level.*(not published|unavailable)/i),
    ).toBeVisible();
  });

  test('Herds, destinations and symptoms are pickers; no raw id or tool name appears on the Health desk.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page, 'Health');
    // The herd is addressed by raw engine id...
    await expect(office.getByText(/H-001/).first()).toBeVisible();
    // ...and there are no destination or symptom pickers. The report: health
    // is a tab on one herd page, not a Health desk.
    test.fail(
      true,
      'gap: there are no destination or symptom pickers - the herd is addressed by raw engine id and no Health desk exists',
    );
    await expect(
      office.getByRole('combobox', { name: /destination/i }),
    ).toBeVisible();
  });

  test('Head is bounded by the herd and defaults to all, and the typed confirmation matches the herd name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByText('Herd page').first()).toBeVisible();
    // No depopulation or sale form with a bounded head stepper exists. The
    // report: the dialog would need "head bounded by the herd and defaulted to
    // all", plus "a typed confirmation that must match the herd name".
    test.fail(
      true,
      'gap: no depopulation or sale form has a bounded head stepper defaulted to the whole herd, and no typed herd-name confirmation exists',
    );
    await expect(
      office.getByRole('spinbutton', { name: /head/i }),
    ).toBeVisible();
  });

  test('The depopulation preview shows head, indemnity estimate with basis and disposal obligation before confirm, and the receipt posts the final amount.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    await expect(office.getByText('Herd page').first()).toBeVisible();
    // No indemnity is ever estimated or posted. The report: "indemnity
    // estimate is read as the final payment" is a named risk the UI must not
    // create.
    test.fail(
      true,
      'gap: no depopulation preview or receipt - indemnity is never estimated with its basis, the disposal obligation is not shown, and no final amount is posted',
    );
    await expect(
      office.getByRole('region', { name: 'Depopulation preview' }),
    ).toBeVisible();
  });

  test('A certificate shows its identity, destination, expiry and accepting outlets before issue.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await herdPage(page);
    // The gate marks the certificate check as one it cannot make...
    const gate = saleGate(office);
    await expect(gate.getByText('Movement certificate')).toBeVisible();
    await expect(gate.getByText('Not checked').first()).toBeVisible();
    // ...and there is no certificate preview. The report: "A certificate's
    // accepting or refusing outlets are never listed before a movement."
    test.fail(
      true,
      'gap: no movement certificate is displayed or issued anywhere, so its identity, destination, expiry and accepting outlets are never shown before issue',
    );
    await expect(office.getByText(/accepting outlets/i)).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, Escape closes every dialog and returns focus, axe is clean for serious/critical, and a test names the standstill refusal.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Office', exact: true }).focus();
    await page.keyboard.press('Enter');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    // Escape does not close the Farm office dialog (the office has a focus
    // trap but no Escape handler), so focus is never returned.
    await page.keyboard.press('Escape');
    test.fail(
      true,
      'gap: Escape does not close the Farm office dialog, so focus is never returned to the Office button; no standstill refusal exists either',
    );
    await expect(office).toBeHidden();
    await expect(
      page.getByRole('button', { name: 'Office', exact: true }),
    ).toBeFocused();
  });
});
