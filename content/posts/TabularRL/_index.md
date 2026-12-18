---
title: "Tabular Reinforcement Learning: Classical Methods"
description: "A comprehensive guide to foundational RL algorithms including Dynamic Programming, Monte Carlo, and Temporal Difference methods"
date: 2026-02-01T10:00:00+00:00
draft: false
slug: "tabular-rl"
categories:
  - Reinforcement Learning
  - Tutorial
tags:
  - RL
  - Dynamic Programming
  - Monte Carlo
  - Temporal Difference
  - Q-Learning
  - SARSA
  - Machine Learning
---

Tabular reinforcement learning is the foundation of modern RL algorithms. These methods work with finite state and action spaces. They store value estimates in tables, which is why they are called "tabular". You must understand these algorithms before you move on to function approximation and deep RL.

This series covers six fundamental algorithms. It starts with model-based methods and then moves to model-free methods.

---

## The Landscape of Tabular RL

```
                    Tabular RL Methods
                           │
           ┌───────────────┴───────────────┐
           │                               │
    Model-Based                      Model-Free
  (Requires P, R)                 (Learns from experience)
           │                               │
    ┌──────┴──────┐              ┌─────────┴─────────┐
    │             │              │                   │
  Value       Policy          Monte              Temporal
 Iteration   Iteration        Carlo              Difference
                                │                    │
                           First-Visit         ┌─────┴─────┐
                           MC Control          │           │
                                            On-Policy   Off-Policy
                                            (SARSA)    (Q-Learning)
                                                            │
                                                      Double Q-Learning
```

---

## Dynamic Programming Methods

These methods need complete knowledge of the environment dynamics: the transition probabilities and the rewards. They solve the Bellman equations exactly.

### [Value Iteration](value-iteration)

**Idea:** Apply the Bellman optimality operator again and again until the value function converges. Then extract the optimal policy.

| Aspect | Details |
|--------|---------|
| Type | Model-based |
| Updates | Synchronous sweeps over all states |
| Complexity | $O(\|S\|^2\|A\|)$ per iteration |
| Convergence | Guaranteed (contraction mapping) |

**When to use:** You have the full MDP model, and you can afford to iterate over all states.

---

### [Policy Iteration](policy-iteration)

**Idea:** Alternate between two steps: (1) evaluate the current policy, and (2) improve it greedily. The algorithm converges to the optimal policy in a finite number of steps.

| Aspect | Details |
|--------|---------|
| Type | Model-based |
| Updates | Policy evaluation + improvement cycles |
| Complexity | Higher per iteration, but fewer iterations |
| Convergence | Guaranteed in at most $\|A\|^{\|S\|}$ iterations |

**When to use:** You need exact policy evaluation, or the state space is small.

---

## Monte Carlo Methods

Monte Carlo methods learn from complete episodes of experience. They need no model, only sampled trajectories.

### [On-Policy First-Visit Monte Carlo Control](on-policy-monte-carlo-control)

**Idea:** Run episodes with an $\varepsilon$-greedy policy and compute the returns. Update the Q-values from the first visit to each state-action pair.

| Aspect | Details |
|--------|---------|
| Type | Model-free, on-policy |
| Updates | End of each episode |
| Bias | None (uses true returns) |
| Variance | High |

**When to use:** Episodic tasks where you can wait for complete trajectories. It is also a good choice when bootstrapping adds too much bias.

---

## Temporal Difference Methods

TD methods combine the strengths of DP and MC. Like MC, they learn from experience. Like DP, they update estimates from other estimates (bootstrapping).

### [SARSA](sarsa)

**Idea:** Update the Q-values with the TD error. The TD target uses the next action that the policy actually takes.

$$Q(s,a) \leftarrow Q(s,a) + \alpha \left[ r + \gamma Q(s',a') - Q(s,a) \right]$$

| Aspect | Details |
|--------|---------|
| Type | Model-free, on-policy |
| Updates | Every step |
| Learns | $Q^{\pi_\varepsilon}$ (policy being followed) |
| Name | State-Action-Reward-State-Action |

**When to use:** You want the learned policy to account for exploration. SARSA is safer in environments with cliffs or penalties.

---

### [Q-Learning](q-learning)

**Idea:** Update the Q-values with the maximum over the next actions, whatever action the agent actually takes.

$$Q(s,a) \leftarrow Q(s,a) + \alpha \left[ r + \gamma \max_{a'} Q(s',a') - Q(s,a) \right]$$

| Aspect | Details |
|--------|---------|
| Type | Model-free, off-policy |
| Updates | Every step |
| Learns | $Q^*$ (optimal policy directly) |
| Issue | Maximization bias |

**When to use:** You want to learn the optimal policy while you explore with a different behavior policy.

---

### [Double Q-Learning](double-q-learning)

**Idea:** Use two Q-tables to separate action selection from action evaluation. This removes the maximization bias.

$$Q_1(s,a) \leftarrow Q_1(s,a) + \alpha \left[ r + \gamma Q_2(s', \arg\max_{a'} Q_1(s',a')) - Q_1(s,a) \right]$$

| Aspect | Details |
|--------|---------|
| Type | Model-free, off-policy |
| Updates | Every step (alternating Q-tables) |
| Learns | $Q^*$ (with reduced bias) |
| Advantage | Unbiased value estimates |

**When to use:** Q-learning overestimates values. This is common in stochastic environments.

---

## Quick Comparison

| Algorithm | Model | Policy | Bias | Variance | Update Frequency |
|-----------|-------|--------|------|----------|-----------------|
| Value Iteration | Required | — | None | None | Sync sweeps |
| Policy Iteration | Required | — | None | None | Sync sweeps |
| MC Control | Free | On | None | High | Episode end |
| SARSA | Free | On | Bootstrap | Medium | Every step |
| Q-Learning | Free | Off | Bootstrap + Max | Medium | Every step |
| Double Q-Learning | Free | Off | Bootstrap | Medium | Every step |

---

## Learning Path

I recommend that you study these algorithms in this order:

1. **Value Iteration:** learn the Bellman optimality equation.
2. **Policy Iteration:** see how evaluation and improvement work together.
3. **Monte Carlo Control:** move to model-free learning.
4. **SARSA:** learn bootstrapping and TD errors.
5. **Q-Learning:** learn off-policy learning.
6. **Double Q-Learning:** learn the details of maximization bias.

Each article includes:
- An intuitive explanation of the core idea
- Formal pseudocode
- A Python implementation
- Key theoretical points
- A comparison with related methods

---

## Prerequisites

Before you start this series, you should know these topics:

- **Markov decision processes (MDPs):** states, actions, transitions, rewards
- **Bellman equations:** value functions, optimality conditions
- **Basic probability:** expected values, sampling

---

*This series covers tabular methods. For function approximation and deep RL, read the [Deep RL](/posts/DeepRL/) series.*
