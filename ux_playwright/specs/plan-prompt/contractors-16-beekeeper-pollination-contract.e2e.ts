import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Beekeeper pollination contract - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Farm-map neighbour marker "Willow Creek
 * Apiary" (west, relationship meter); Pollination panel with offers; bloom
 * timeline on the field card; hive-count stepper; contract inspector;
 * settlement card; spray form bee-hazard warning.
 *
 * Analysis (Partially supported): the engine already times pollination offers
 * to crop bloom, caps hives at living unreserved colonies, enforces one
 * accepted contract per year and settles a real fee, and the Apiary desk has a
 * Pollination tab, a bloom calendar and bee-hazard chips, but the player never
 * sees an offer board, hive-count stepper, accept preview, contract inspector
 * or settlement card, and the accept form does not even carry the offer, hive
 * count, field or crop the engine requires.
 *
 * Results (prompt_results/entity-readiness/contractors/beekeeper-pollination-contract):
 * partially functional; findings 4 medium, 3 low - the offer generator is
 * module-private (BEE-01), the quoted per-hive fee is an upper bound settled in
 * two legs (BEE-02), a zero-delivery contract keeps the 25% deposit as income
 * (BEE-03) and a next-year contract reserves colonies for the current year
 * (BEE-04).
 */
const prompt = loadPrompt('plan-prompt/contractors-16-beekeeper-pollination-contract.md');

/** The Apiary desk inside the Farm office. */
async function apiaryDesk(page: Page) {
  await openOffice(page, 'Apiary');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByRole('region', { name: 'Apiary desk' })).toBeVisible();
  return office;
}

/** The Apiary desk with one section tab selected. */
async function apiaryTab(page: Page, tab: string) {
  const office = await apiaryDesk(page);
  await office.getByRole('tab', { name: tab }).click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can rent hives for a blooming field and see colonies placed without reading an offer ID format.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await apiaryTab(page, 'Pollination');
    // The desk publishes bloom overlap and the contract book, but no offers.
    await expect(office.getByText('Pollination overlap')).toBeVisible();
    await expect(office.getByText('Contracts', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: accept_contract is a dropdown entry whose form carries only `action` and an optional `colonyId`, so it cannot supply the `offerId`, `hiveCount`, `fieldId` or `cropId` the handler reads; no offer is ever rendered to rent hives from',
    );
    await expect(
      office.getByRole('region', { name: /pollination offers/i }),
    ).toBeVisible();
    await expect(office.getByText(/\d+ of 30 hives available/)).toBeVisible();
  });

  test('The per-hive fee, hive count and total are shown before accepting.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await apiaryTab(page, 'Pollination');
    await expect(office.getByText('Pollination overlap')).toBeVisible();
    test.fail(
      true,
      'gap: no offers board renders the per-hive fee, a hive-count control or a fee total, so nothing is shown before accepting; BEE-02 adds that even the quoted feeCentsPerHive is an upper bound - 25% posts as a deposit and Night settles fee x fulfilledColonies x feeFactor (coverage, forage, fallout and settlement-risk factors, all <= 1), so a "Deposit now" / "Balance at settlement" split is required',
    );
    await expect(office.getByText(/\$\d+\/hive/)).toBeVisible();
    await expect(office.getByText(/total/i)).toBeVisible();
    await expect(office.getByText(/estimated fee/i)).toBeVisible();
    await expect(office.getByText(/deposit now/i)).toBeVisible();
    await expect(office.getByText(/balance at settlement/i)).toBeVisible();
    await expect(
      office.getByRole('spinbutton', { name: /hives/i }),
    ).toBeVisible();
  });

  test('Capacity reflects living colonies and cannot be exceeded.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await apiaryDesk(page);
    // Living colonies are counted in the header before any contract exists.
    await expect(office.getByText(/^Hives: \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no hive-count stepper bounded by living unreserved colonies; the form has no hiveCount input at all, so capacity can only be rejected by the engine after submission as OVER_CAPACITY (BEE-05: maxHives is the living-unreserved count but is not re-capped to the 30-colony rule)',
    );
    const stepper = office.getByRole('spinbutton', { name: /hives/i });
    await expect(stepper).toHaveAttribute('max', /\d+/);
    await expect(office.getByText(/\d+ of \d+ hives/)).toBeVisible();
  });

  test('One contract per field per year is enforced with a helpful message.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await apiaryTab(page, 'Pollination');
    await expect(office.getByText('Contracts', { exact: true })).toBeVisible();
    test.fail(
      true,
      "gap: the one-contract-per-field rule is enforced only as the raw `DUPLICATE_YEAR` code, which has no language.ts copy, no pre-check in a preview and no link to the existing contract (the offer year is bumped past an existing contract instead)",
    );
    await expect(
      office.getByText(/already have a pollination contract for this field/i),
    ).toBeVisible();
  });

  test('The bloom-confidence label is visible before acceptance and recorded at settlement.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await apiaryTab(page, 'Bloom');
    // The bloom calendar exists, but only with a generic estimate caveat.
    await expect(office.getByText('Bloom calendar')).toBeVisible();
    await expect(
      office.getByText(/edges are estimates, not measured dates/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no bloom-confidence string ("Crop in bloom", "Projected bloom", "Calendar estimate", "Nectar-season estimate") exists before acceptance, and no settlement line records the confidence earned. The engine already classifies the window (crop in bloom / projected bloom from <stage> / projected window elapsed / calendar bloom fallback / nectar season fallback) and prices the settlement risk factor 1.0 / 0.85 / 0.6 / 0.9 / 0.8 (unknown 0.75)',
    );
    await expect(
      office.getByText(
        /crop in bloom|projected bloom|calendar estimate|nectar-season estimate/i,
      ),
    ).toBeVisible();
  });

  test('On-farm hive contribution visibly drops while colonies are rented.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await apiaryDesk(page);
    await expect(office.getByText(/^Hives: \d+/)).toBeVisible();
    test.fail(
      true,
      "gap: rented colonies are excluded from on-farm foraging in the engine, but the Apiary header shows only totals: no before -> after drop and no why note, so the trade-off reads as a bug",
    );
    await expect(
      office.getByText(/colonies are working the neighbour's fields/i),
    ).toBeVisible();
  });

  test('Spraying a blooming field with hives nearby warns before confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    const notices = office.getByRole('region', { name: 'Pollinator notices' });
    // The sprayer care card lists notices, but only after the fact.
    await expect(notices).toBeVisible();
    await expect(
      notices.getByText(/A notice covers a bloom spray for \d+ days/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the spray confirm has no bee-hazard step: neither the hive proximity nor the expected yield factor is shown, and there is no dusk-spray or cancel choice',
    );
    await expect(office.getByText(/bee hazard/i)).toBeVisible();
    await expect(
      office.getByRole('radio', { name: /spray at dusk/i }),
    ).toBeVisible();
  });

  test('The fee posts once, is inspectable in the contract and the journal, and counts in NAV.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await apiaryTab(page, 'Pollination');
    await expect(office.getByText('Contracts', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: contract records are a bare id plus label; there is no fee line, no settlement card, no NAV note and no journal link to inspect the posted fee. The engine posts a 25% deposit at acceptance and the remainder at Night under settlement once-keys (BEE-02), and a zero-delivery contract keeps the deposit as income (BEE-03)',
    );
    await expect(office.getByText(/fee posted/i)).toBeVisible();
    await expect(office.getByText(/NAV/i)).toBeVisible();
  });

  test('A cancelled contract returns colonies and does not leave a phantom charge.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await apiaryTab(page, 'Pollination');
    await expect(office.getByText('Pollination overlap')).toBeVisible();
    test.fail(
      true,
      'gap: cancel_contract exists only in the dropdown and the fee outcome is never stated before confirming; there is no contract card showing the returned colonies or the refunded deposit. The engine refunds the deposit exactly once under `pollinationDepositRefundOnceKey` and reports `cancellationFeeCents: 0`, `feePolicy` and `refundedCents`, but none of that reaches the player',
    );
    await expect(office.getByText(/colonies return|returned/i)).toBeVisible();
    await expect(
      office.getByRole('button', { name: /cancel contract/i }),
    ).toBeVisible();
  });

  test('No raw tool name, offer id or JSON appears on the pollination board; ids live only in hover titles or the inspector disclosure.', async ({
    page,
  }) => {
    await startFarm(page);
    await apiaryTab(page, 'Pollination');
    await plainLanguage(page);
    test.fail(
      true,
      'gap: contract records print the raw id in mono as the primary label; there is no offer board and no hover-title or inspector disclosure for ids (offer ids are `POLL-<year>-<field>-<start>-<end>` or `POLL-<year>-<start>-<end>`)',
    );
    const first = page
      .getByRole('dialog', { name: 'Farm office' })
      .locator('li .font-mono')
      .first();
    await expect(first).toHaveAttribute('title', /./);
  });

  test('The hive stepper is bounded by living colonies, defaults to the recommended count, and shows the coverage in hives/acre.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await apiaryDesk(page);
    await expect(office.getByText(/^Hives: \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: no hive stepper exists, so it can neither be bounded, defaulted to the recommended count, nor show a coverage bar in hives/acre',
    );
    await expect(
      office.getByRole('spinbutton', { name: /hives/i }),
    ).toHaveValue('1');
    await expect(office.getByText(/hives\/acre/i)).toBeVisible();
  });

  test('The accept preview shows total fee, cash after, colonies left and the on-farm contribution given up before the player confirms.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await apiaryTab(page, 'Pollination');
    await expect(office.getByText('Pollination overlap')).toBeVisible();
    test.fail(
      true,
      'gap: there is no accept preview at all - no per-hive fee x hives total, no cash before -> after, no colonies-left line and no on-farm contribution line before the confirm button',
    );
    await expect(office.getByText(/cash after/i)).toBeVisible();
    await expect(office.getByText(/colonies left/i)).toBeVisible();
    await expect(
      office.getByText(/on-farm contribution/i),
    ).toBeVisible();
  });

  test('Accepting ends in an in-dialog receipt with the confidence label recorded, and the dialog closes only from "Done".', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await apiaryTab(page, 'Pollination');
    await expect(office.getByText('Contracts', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: accepting is a generic action-dialog receipt; it carries no colonies reserved, hives placed, total fee, confidence recorded or colony count before -> after, and offers no "Do another"',
    );
    await expect(office.getByText(/colonies reserved/i)).toBeVisible();
    await expect(
      office.getByRole('button', { name: 'Do another' }),
    ).toBeVisible();
  });

  test('A 360 px render of the accept wizard has no horizontal overflow, and axe reports no serious or critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await apiaryTab(page, 'Pollination');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no accept wizard to render at 360 px; only the open Pollination tab could be checked for overflow and axe',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('region', { name: /accept preview/i }),
    ).toBeVisible();
  });
});
