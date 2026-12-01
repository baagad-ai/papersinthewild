# Experiment spec: W40 debate stop sign

## Question

What accuracy trade-off does the released ledger score when rows with a changed round-one majority use saved initial-majority correctness instead of recorded final correctness?

## Data and policy

Input is the unmodified public `per_debate_r1_features.csv` from DebateLedger. For each triggered row, `r1_majority_changed=1` substitutes the saved `init_majority_correct` flag for the saved `final_correct` flag; other rows retain `final_correct`. The CSV has correctness flags, not initial or final answer text, so this produces a counterfactual score. It does not execute an answer freeze or a debate controller.

## Ledger

- **Collapse prevented:** changed at round one, initial majority correct, final answer incorrect.
- **Correction lost:** changed at round one, initial majority incorrect, final answer correct.
- **Equal-weight net:** collapses prevented minus corrections lost.
- **Accuracy delta:** replay accuracy minus recorded final accuracy.
- **Break-even collapse/correction weight ratio:** corrections lost divided by collapses prevented. With correction weight fixed at 1, collapse prevention must be valued at this ratio for the counterfactual replay to break even.

Report the same ledger overall and by `model`. The script rejects absent required columns and non-binary input fields, and its self-test exercises both event directions.

## Boundary

This is a zero-API retrospective policy replay of released data. It is not a new model run, a live intervention, a causal result, or evidence that this policy generalizes beyond these rows.

## Cohort note

This replay covers all 6,925 rows in the released feature CSV. It is distinct from the paper's separate 1,255-trace policy replay, so its signed ledger must not be compared as though it used that policy-replay cohort.
