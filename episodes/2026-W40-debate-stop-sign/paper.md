# Paper: Stop at the first sway?

**Title:** Measuring Collapse and Correction in Homogeneous-Panel LLM Debate  
**Authors:** Xin Li, Mengbing Liu, Chau Yuen  
**arXiv:** [2609.35279](https://arxiv.org/abs/2609.35279)  
**Submitted:** 28 September 2026

The paper separates two movements that final accuracy hides: debate can turn an initially correct majority wrong (collapse), or turn an initially wrong majority right (correction). It reports 253 collapses across 6,925 MMLU-Pro debates and cautions that preventing collapse alone can recommend the wrong intervention.

This episode scores one deliberately blunt rule against the released row-level features: when the round-one majority changes, substitute its saved initial-majority correctness for its saved final correctness. The CSV contains correctness flags, not answer text, so this is an outcome-level counterfactual, not an executed freeze or a new model run. It makes no causal or generalization claim.

## Sources and attribution

- Paper: Li, Liu, and Yuen (2026), [arXiv:2609.35279](https://arxiv.org/abs/2609.35279).
- Data: [`LiXin97/DebateLedger`](https://github.com/LiXin97/DebateLedger), `abc_exp/results/per_debate_r1_features.csv`, downloaded from [the raw public file](https://raw.githubusercontent.com/LiXin97/DebateLedger/main/abc_exp/results/per_debate_r1_features.csv). The source project identifies its data as **CC BY 4.0**; this unmodified copy preserves attribution to Xin Li, Mengbing Liu, and Chau Yuen. Provenance: repository commit `cf84b4f4fd31c9888a8b04ac19c2e1749fa8620e` (2026-09-28), Git blob `1bdde112e3b0be31352e22fed66541eb90f2a46e`.
- Source code in DebateLedger is MIT-licensed. This episode uses no source-project code.
