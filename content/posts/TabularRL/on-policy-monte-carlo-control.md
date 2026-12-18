---
title: "On-Policy First-Visit Monte Carlo Control"
description: "Learn Monte Carlo methods for reinforcement learning using complete episode returns"
date: 2026-02-01T10:03:00+00:00
draft: false
slug: "on-policy-monte-carlo-control"
categories:
  - Reinforcement Learning
  - Tutorial
tags:
  - RL
  - Monte Carlo
  - Model-Free
  - On-Policy
---

Monte Carlo methods learn from complete episodes of experience. They do not need a model of the environment. On-Policy First-Visit MC Control explores with an $\varepsilon$-greedy policy. It updates the Q-values from the returns that it observes after the first visit to each state-action pair.

---

## The Core Idea

Monte Carlo methods do not compute expected values from a known model. Instead, they estimate values as the average of observed returns:

$$Q(s,a) \approx \mathbb{E}[G_t | S_t = s, A_t = a]$$

The algorithm has four steps:
1. Generate an episode with the current policy.
2. For each state-action pair in the episode, compute the return $G$ from its first visit only.
3. Update the Q-values with the average of all observed returns.
4. Make the policy $\varepsilon$-greedy with respect to Q.

This method needs complete episodes. We must reach a terminal state before we can compute the returns.

---

## Pseudocode

```
Algorithm: On-Policy First-Visit MC Control (ε-greedy)

Input:
    γ          - discount factor ∈ [0, 1]
    ε          - exploration rate ∈ (0, 1]
    num_episodes

Output:
    Q          - action-value function estimate
    π          - ε-greedy policy (approximately optimal)

Initialize:
    Q(s,a) ← arbitrary for all s ∈ S, a ∈ A
    Returns(s,a) ← empty list for all s ∈ S, a ∈ A

Repeat for each episode:
    #---------------------------
    # Generate episode using π (ε-greedy w.r.t. Q)
    #---------------------------
    episode ← []
    s ← initial state
    While s is not terminal:
        a ← ε-greedy action from Q(s,·)
             // with prob ε: random action
             // with prob 1-ε: argmax_a Q(s,a)
        s', r ← take action a, observe next state and reward
        episode.append((s, a, r))
        s ← s'

    #---------------------------
    # Compute returns and update Q
    #---------------------------
    G ← 0
    visited ← empty set

    For t = len(episode)-1 down to 0:
        s_t, a_t, r_{t+1} ← episode[t]
        G ← γ·G + r_{t+1}

        If (s_t, a_t) not in visited:      # first-visit check
            visited.add((s_t, a_t))
            Returns(s_t, a_t).append(G)
            Q(s_t, a_t) ← mean(Returns(s_t, a_t))

Until convergence or num_episodes reached

# Final policy (can be made greedy, ε=0)
π(s) ← argmax_a Q(s,a)

Return Q, π
```

---

## Python Implementation

```python
import numpy as np
from collections import defaultdict
import random

def epsilon_greedy(Q, state, epsilon, num_actions):
    """Select action using epsilon-greedy policy."""
    if random.random() < epsilon:
        return random.randint(0, num_actions - 1)
    else:
        return np.argmax(Q[state])

def mc_control_first_visit(env, num_episodes, gamma=0.99, epsilon=0.1):
    """
    On-Policy First-Visit Monte Carlo Control.

    Args:
        env: Environment with reset() and step(action) methods
        num_episodes: Number of episodes to run
        gamma: Discount factor
        epsilon: Exploration rate

    Returns:
        Q: Action-value function as dict
        pi: Greedy policy as dict
    """
    num_actions = env.action_space.n

    # Initialize Q-values and returns
    Q = defaultdict(lambda: np.zeros(num_actions))
    returns = defaultdict(list)

    for episode in range(num_episodes):
        # Generate episode
        trajectory = []
        state = env.reset()
        done = False

        while not done:
            action = epsilon_greedy(Q, state, epsilon, num_actions)
            next_state, reward, done, _ = env.step(action)
            trajectory.append((state, action, reward))
            state = next_state

        # Compute returns and update Q (backward pass)
        G = 0
        visited = set()

        for t in range(len(trajectory) - 1, -1, -1):
            state, action, reward = trajectory[t]
            G = gamma * G + reward

            # First-visit check
            if (state, action) not in visited:
                visited.add((state, action))
                returns[(state, action)].append(G)
                Q[state][action] = np.mean(returns[(state, action)])

    # Extract greedy policy
    pi = {s: np.argmax(Q[s]) for s in Q}

    return dict(Q), pi
```

---

## Key Points

### 1. First-Visit vs Every-Visit

- **First-visit:** updates Q only at the first occurrence of $(s,a)$ in an episode.
- **Every-visit:** updates Q at all occurrences.

Both converge to the true value. First-visit has cleaner theoretical properties (unbiased estimates). Every-visit often has lower variance in practice.

### 2. Why $\varepsilon$-greedy

On-policy MC needs continued exploration so that the agent visits all state-action pairs. Without $\varepsilon > 0$, you can get stuck with a suboptimal deterministic policy that never visits some states.

### 3. Incremental Mean Update

To save memory, replace the returns list with an incremental update:

```python
N[s, a] += 1
Q[s, a] += (1 / N[s, a]) * (G - Q[s, a])
```

This update does not store all the returns. It computes the running mean online.

### 4. GLIE Convergence

**Greedy in the limit with infinite exploration (GLIE):** if $\varepsilon$ decays to 0 and the agent still visits all state-action pairs infinitely often, MC control converges to $Q^*$.

A common schedule is $\varepsilon_k = \frac{1}{k}$, where $k$ is the episode number.

### 5. No Bootstrapping

MC waits for the full episode return. TD methods do not. This has two effects:
- **High variance:** the returns depend on many random actions.
- **Zero bias:** MC uses true returns, not estimates.

---

## Monte Carlo vs Dynamic Programming

| Aspect | Dynamic Programming | Monte Carlo |
|--------|---------------------|-------------|
| Model required | Yes (P, R) | No |
| Update timing | Synchronous sweeps | After each episode |
| Bias | None | None |
| Variance | None (exact) | High |
| Works for | Known MDPs | Any episodic task |

---

## When to Use Monte Carlo

**Strengths:**
- No model required
- Unbiased value estimates
- Simple to implement
- Works well when episodes are short

**Limitations:**
- Works only for episodic tasks
- High variance means that it needs many episodes
- Must wait until the end of the episode to learn

**Best for:** Episodic tasks where you can wait for complete trajectories, or tasks where bootstrapping adds too much bias (for example, partially observable environments).

---

*Next: [SARSA](../sarsa), which combines the strengths of MC and DP with temporal difference learning.*
