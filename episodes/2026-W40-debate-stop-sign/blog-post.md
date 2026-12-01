---
title: "The debate stop sign lost 486 correct rows."
subtitle: "Counterfactual label replay, not a live intervention."
date: 2026-09-30
episode: 7
paper: "Measuring Collapse and Correction in Homogeneous-Panel LLM Debate"
paper_url: "https://arxiv.org/abs/2609.35279"
tags: [ai, papers-in-the-wild]
---

# The debate stop sign lost 486 correct rows.

I scored a stop-sign rule against 6,925 saved AI debate rows. Whenever the Round 1 majority changed, I substituted the initial majority's saved correctness for the recorded final correctness. The replay flags 149 rows that would gain correctness and 635 that would lose it.

The net is ugly: 486 fewer correct outcomes. Recorded final accuracy was 4,021 of 6,925, or 58.06%. The counterfactual score is 3,535 of 6,925, or 51.05%. That is a fall of 7.02 percentage points.

This is not a live stop sign and not a new model run. The released CSV records correctness flags, not answer text. I replayed an outcome rule: on rows whose saved `r1_majority_changed` flag is 1, substitute saved `init_majority_correct` for saved `final_correct`. The rest keep their recorded final correctness.

---

## The paper

[Measuring Collapse and Correction in Homogeneous-Panel LLM Debate](https://arxiv.org/abs/2609.35279) asks a useful question hidden by a single final-accuracy number: when debate changes a majority, did it break an initially correct one or rescue an initially wrong one?

Its answer is that both movements matter. A rule that blocks every late change can prevent some collapses while also blocking corrections. The released DebateLedger features let us score that trade directly, with no API calls and no claim about how a live controller would behave.

> A stop sign only helps if more debates are heading into the ditch than climbing out.


## The replay

The trigger fires on 1,517 rows. Only 784 of those change measured correctness. The other 733 triggered rows land on the same correctness either way, so they make no difference to the score.

| Ledger | Recorded final | Counterfactual replay | Difference |
|---|---|---|---|
| Correct rows | 4,021 / 6,925 | 3,535 / 6,925 | -486 |
| Accuracy | 58.06% | 51.05% | -7.02 pp |
| Rule triggered | n/a | 1,517 / 6,925 | 21.91% |
| Changed correctness | n/a | 784 / 1,517 | 149 gained; 635 lost |
| Unchanged correctness | n/a | 733 / 1,517 | same score |

*All-row outcome ledger from build/runs/replay-summary.json. Accuracy delta is expressed in percentage points.*


Under this counterfactual, 149 collapse rows would be scored correct because their saved initial majority was correct. It would score 635 correction rows wrong, replacing a correct recorded final label with a wrong initial-majority label. With equal value for either outcome, that is 149 minus 635: -486.

The policy would break even only if preventing one collapse were worth 4.2617 times losing one correction. That may be the right exchange in a particular safety setting. It is not the default score here.

Of the source ledger's 253 rows labelled `collapsed=1`, the counterfactual assigns initial-majority correctness to 149. That is a real slice of the problem, and also why the tempting headline, "save the collapses," is not enough.

## Six ledgers, not a ranking

The rows come from six model labels. Their sample sizes range from 200 to 2,161, so these are descriptive splits, not a controlled ranking. `llama-3.1-8b` has 2,003 rows but 1,990 unique `question_id` values, another reason to keep the table descriptive.

| Model | Rows | Triggered | Prevented / lost | Net | Break-even ratio | Delta |
|---|---|---|---|---|---|---|
| gemini/3-flash | 200 | 7 | 1 / 2 | -1 | 2.00 | -0.50 pp |
| openai/gpt-5.4-mini | 200 | 12 | 0 / 9 | -9 | n/a | -4.50 pp |
| vllm/llama-3.1-8b | 2,003 | 308 | 43 / 71 | -28 | 1.65 | -1.40 pp |
| vllm/phi-4-mini | 2,161 | 445 | 67 / 118 | -51 | 1.76 | -2.36 pp |
| vllm/qwen3-4b | 2,161 | 656 | 35 / 374 | -339 | 10.69 | -15.69 pp |
| vllm/qwen3-8b | 200 | 89 | 3 / 61 | -58 | 20.33 | -29.00 pp |

*Per-model descriptive ledger from build/runs/replay-summary.json. Delta is replay accuracy minus recorded final accuracy.*


Every split loses equal-weight accuracy. The size of the loss varies, but a six-label ledger with uneven cohorts cannot tell us which model is intrinsically better at debate.

---

## The paper's stop sign is a different road

The paper reports the same fixed Round 1 majority-change rule on a separate 1,255-trace cohort: 56 prevented, 69 lost, net -13, accuracy change -1.04 percentage points, and break-even ratio 1.23.

Those figures are not a matched comparison to this replay. [Table 7 in the paper's HTML version](https://arxiv.org/html/2609.35279v1) says the cohorts differ. The paper's ledger and this all-row released-feature replay point at the same question, but they count different roads.

## Honest accounting

This replay substitutes one saved correctness flag for another. It does not know the initial or final answer text, does not run agents, and does not establish what a real freeze would make any model say. It also does not prove that preserving a first majority causes a worse result. It only scores the counterfactual rule over the released labels.

The source data is [DebateLedger](https://github.com/LiXin97/DebateLedger), specifically its public `per_debate_r1_features.csv`, credited by the project under CC BY 4.0. The episode copy is unmodified; its provenance, commit, and Git blob are in [paper.md](https://github.com/baagad-ai/papersinthewild/blob/main/episodes/2026-W40-debate-stop-sign/paper.md).

## Try it yourself

```bash
git clone https://github.com/baagad-ai/papersinthewild.git
cd papersinthewild/episodes/2026-W40-debate-stop-sign
node build/replay.mjs --selftest
node build/replay.mjs
```

Read the [paper](https://arxiv.org/abs/2609.35279), then open `build/runs/replay-summary.json`. The rule is small enough to inspect: triggered rows substitute saved initial-majority correctness for saved final correctness. The ledger tells you exactly what that trade costs.

The useful lesson is smaller than a new debate controller. When a debate changes its mind, first ask whether it is falling off a cliff or climbing out of a hole. A stop sign treats both motions the same. This ledger says that is expensive.
