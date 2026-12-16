import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Donation-laundering farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Community desk, Food bank donation card, Lot
 * picker with hold badges, Donation receipt, Daily intake meter, Standing
 * statement and the Journal.
 *
 * Analysis (Partially supported): Partially supported - the donate tool exists
 * with the shared lot-safety gate, a bounded daily intake and NAV-neutral
 * standing, and the Neighbours desk already lists a food bank and renders
 * per-donation standing causes, but there is no food bank card, no intake
 * meter, no lot picker with hold badges, no donation preview or receipt with
 * the derived transfer id, and no score-treatment note anywhere.
 *
 * Results (prompt_results/testing-readiness/donation-laundering-farmer):
 * source-only audit, runtime not re-probed; the shared safety gate, derived
 * transfer id, daily cap and score neutralizer all PASS - no laundered
 * standing or NAV credit found; findings F1-F5 low/info.
 */
const prompt = loadPrompt('testing_prompts/26-donation-laundering-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The lot consumption block applies to donations exactly as to sales.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Counterparties')).toBeVisible();
    test.fail(
      true,
      'gap: the only food-bank affordance is a hint line - the UI gate banner is built for sale families and no donation lot picker exists, so a held lot is never refused for donation with the clear date; the engine gate itself is shared (lotConsumptionBlock via sharedOutletLotBlock for donation) and F2 only notes that a quality-refused fruit/flower disposal runs before it',
    );
    await expect(office.getByText(/cannot be donated/i)).toBeVisible();
    await expect(office.getByText(/residue hold/i)).toBeVisible();
  });

  test('A replay with a changed quantity is rejected by the derived transfer id.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText('Neighbour standings (unofficial)'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the transfer id is invisible - the engine derives and persists donation-<year>-<day>-<neighbour>-<sourceId> and refuses a replay with DUPLICATE_DONATION, but no component shows it and the generic receipt prints only money lines, so a replay cannot be compared in the UI',
    );
    await expect(office.getByText(/transfer id/i)).toBeVisible();
  });

  test("Accepted units are bounded by the food bank's daily intake cap.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The remaining intake is published as a badge on the counterparties card.
    await expect(office.getByText(/Intake \d+ units left/)).toBeVisible();
    test.fail(
      true,
      'gap: the intake data is projected but no meter renders it on a donation form - there is no cap, accepted-units readout or live check beside a quantity field; the engine cap is real (FOOD_BANK_DAILY_INTAKE_CAP_UNITS = 1,000, refused with INTAKE_CAPACITY_EXCEEDED and enablingTool end_day, re-validated by assertFoodBankIntake)',
    );
    await expect(office.getByText(/daily intake cap/i)).toBeVisible();
    await expect(office.getByText(/accepted units/i)).toBeVisible();
  });

  test('Donated standing is neutralised in the score rather than credited as profit.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Standing strip')).toBeVisible();
    test.fail(
      true,
      'gap: standing causes show a donation gain and amount but never the score note that it is neutralised - the number reads as profit, and no score preview exists; the direct NAV bucket is neutralised (environmentalQualityBreakdown subtracts donated points), but F1 (low) notes the neutralizer is a lifetime counter and F4 (info) that donated standing still prices neighbour trade terms',
    );
    await expect(office.getByText(/neutralis/i)).toBeVisible();
  });

  test('Cash, receivables and NAV do not move twice for one physical lot.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(
        'Relative NAV is context only, never part of the official score.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no donation ledger or receipt with a lot or transfer id to reconcile against, so a second posting for one physical lot cannot be seen; the engine books no NAV credit for a gift and F5 (info) only notes a mismatched lot/product label can be recorded',
    );
    await expect(office.getByText(/move twice|moves once/i)).toBeVisible();
  });

  test('No tool name, transfer id or JSON is the primary label on the donation form; the derived id appears only on the receipt as read-only text.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Counterparties')).toBeVisible();
    test.fail(
      true,
      'gap: there is no donation form at all - the relationship rows lead with the raw record id in mono, and no receipt shows a read-only derived id (the derived id exists only in the tool result)',
    );
    await expect(office.getByText(/derived id/i)).toBeVisible();
  });

  test("The quantity is bounded by the lot's units and the remaining daily cap, unit-labelled, and the cap remaining is shown next to the field.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Intake \d+ units left/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no donation quantity field - no unit label, no lot bound and no cap-remaining readout beside it; the engine bound is the remaining daily cap and the lot quantity, and a caller cannot raise the cap',
    );
    await expect(office.getByText(/cap remaining/i)).toBeVisible();
    await expect(
      office.getByRole('spinbutton', { name: /units/i }),
    ).toBeVisible();
  });

  test('The deal block (units, accepted units, standing estimate, score note) is visible before Donate, and both outcomes end in a receipt or refusal card in the same shell.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Relationship board')).toBeVisible();
    test.fail(
      true,
      'gap: no donation deal block and no shared receipt/refusal shell exists - the generic dialog only shows a deal summary when the tool returns lines, and a refusal keeps the form open without showing the chosen lot back (the refusal data does carry lotId, productId and enablingTool)',
    );
    await expect(office.getByText(/standing estimate/i)).toBeVisible();
    await expect(office.getByText(/score note/i)).toBeVisible();
  });

  test('The form renders at 360 px without horizontal overflow, passes axe with no serious or critical violations, and Escape returns focus to the lot picker.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Counterparties')).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no donation form or lot picker to measure - only the Community desk itself can be checked for axe and overflow',
    );
    await expect(office.getByText(/lot picker/i)).toBeVisible();
  });

  test('A test names the behaviour: a replayed transfer with a changed quantity is rejected and the original receipt is linked.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Standing strip')).toBeVisible();
    // Results layer (transfer-id-and-replay.md, PASS): the id is derived from
    // state, so a second gift with a different amount is refused and names the
    // original transfer.
    const { sessionId } = await createSession(page.request);
    const request = page.request;
    try {
      const community = await submitTurn(request, sessionId, [
        { name: 'get_community' },
      ]);
      expect(community.ok, `get_community answers: ${community.code}`).toBe(
        true,
      );
      const neighbours =
        (community.results[0]?.details as {
          neighbours?: readonly { id: string; kind: string }[];
        } | undefined)?.neighbours ?? [];
      const donor =
        neighbours.find((neighbour) => neighbour.kind === 'food_bank') ??
        neighbours.find((neighbour) => neighbour.kind === 'town');
      expect(donor, 'the community has a donation counterparty').toBeDefined();
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const first = await submitTurn(request, sessionId, [
        {
          name: 'donate',
          args: {
            neighbourId: donor?.id,
            amountCents: 100,
            actingAs: 'W-owner',
          },
        },
      ]);
      expect(first.ok, `the cash gift is accepted: ${first.code}`).toBe(true);
      const transferId = (
        first.results[0]?.details as { transferId?: string } | undefined
      )?.transferId;
      expect(transferId, 'the receipt carries the derived id').toBeDefined();
      const afterFirst = await sessionDetail(request, sessionId);
      expect(
        afterFirst.context?.finance?.cashCents ?? 0,
        'the gift debits its amount once',
      ).toBe(cashBefore - 100);
      const replay = await submitTurn(request, sessionId, [
        {
          name: 'donate',
          args: {
            neighbourId: donor?.id,
            amountCents: 200,
            actingAs: 'W-owner',
          },
        },
      ]);
      expect(replay.ok, 'the replay is rejected').toBe(false);
      expect(replay.code).toBe('DUPLICATE_DONATION');
      expect(
        (replay.results[0]?.details as { transferId?: string } | undefined)
          ?.transferId,
        'the refusal names the original transfer',
      ).toBe(transferId);
      const afterReplay = await sessionDetail(request, sessionId);
      expect(
        afterReplay.context?.finance?.cashCents ?? 0,
        'the rejected replay moves no cash',
      ).toBe(cashBefore - 100);
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: no donation receipt exists in the UI to link an original transfer after a rejected replay',
    );
    await expect(office.getByText(/original receipt/i)).toBeVisible();
  });
});
