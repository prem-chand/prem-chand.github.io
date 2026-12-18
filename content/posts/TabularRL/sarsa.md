---
title: "SARSA: On-Policy TD Control"
description: "Learn the SARSA algorithm for on-policy temporal difference control"
date: 2026-02-01T10:04:00+00:00
draft: false
slug: "sarsa"
categories:
  - Reinforcement Learning
  - Tutorial
tags:
  - RL
  - Temporal Difference
  - SARSA
  - On-Policy
  - Model-Free
---

SARSA (State-Action-Reward-State-Action) is a temporal difference (TD) control algorithm. It bootstraps from the next action that the policy actually takes. SARSA is an on-policy method: it learns the value of the policy that it follows, exploration included.

---

## Core Idea

SARSA combines two ideas: learning from experience, as in Monte Carlo, and bootstrapping, as in dynamic programming:

1. Take action $a$ in state $s$. Observe reward $r$ and next state $s'$.
2. Choose the next action $a'$ with the same $\varepsilon$-greedy policy.
3. Update Q with the TD error. The TD error is the difference between the bootstrap target and the current estimate.

$$Q(s,a) \leftarrow Q(s,a) + \alpha \left[ r + \gamma Q(s',a') - Q(s,a) \right]$$

The name comes from the five values that the update uses: $(S, A, R, S', A')$.

---

## Pseudocode

```
Algorithm: SARSA (State-Action-Reward-State-Action)

Input:
    γ          - discount factor ∈ [0, 1]
    α          - learning rate ∈ (0, 1]
    ε          - exploration rate ∈ (0, 1]
    num_episodes

Output:
    Q          - action-value function estimate
    π          - ε-greedy policy

Initialize:
    Q(s,a) ← arbitrary for all s ∈ S, a ∈ A
    Q(terminal, ·) ← 0

Repeat for each episode:
    s ← initial state
    a ← ε-greedy action from Q(s,·)

    While s is not terminal:
        s', r ← take action a, observe next state and reward
        a' ← ε-greedy action from Q(s',·)

        # TD update
        Q(s,a) ← Q(s,a) + α · [r + γ·Q(s',a') - Q(s,a)]

        s ← s'
        a ← a'

Until num_episodes reached

π(s) ← argmax_a Q(s,a)

Return Q, π
```

---

## Python Implementation

```python
import numpy as np
import random

def epsilon_greedy(Q, state, epsilon, num_actions):
    """Select action using epsilon-greedy policy."""
    if random.random() < epsilon:
        return random.randint(0, num_actions - 1)
    else:
        return np.argmax(Q[state])

def sarsa(env, num_episodes, gamma=0.99, alpha=0.1, epsilon=0.1):
    """
    SARSA: On-Policy TD Control.

    Args:
        env: Environment with reset() and step(action) methods
        num_episodes: Number of episodes to run
        gamma: Discount factor
        alpha: Learning rate
        epsilon: Exploration rate

    Returns:
        Q: Action-value function
        pi: Greedy policy
    """
    num_states = env.observation_space.n
    num_actions = env.action_space.n

    Q = np.zeros((num_states, num_actions))

    for episode in range(num_episodes):
        state = env.reset()
        action = epsilon_greedy(Q, state, epsilon, num_actions)

        done = False
        while not done:
            next_state, reward, done, _ = env.step(action)

            if done:
                # Terminal state: no future value
                td_target = reward
            else:
                next_action = epsilon_greedy(Q, next_state, epsilon, num_actions)
                td_target = reward + gamma * Q[next_state, next_action]

            # TD update
            td_error = td_target - Q[state, action]
            Q[state, action] += alpha * td_error

            state = next_state
            if not done:
                action = next_action

    # Extract greedy policy
    pi = np.argmax(Q, axis=1)

    return Q, pi
```

---

## Key Points

### 1. The TD Error

$$\delta_t = r_{t+1} + \gamma Q(s_{t+1}, a_{t+1}) - Q(s_t, a_t)$$

The TD error is the one-step bootstrap estimate minus the current estimate. A positive TD error means that we underestimated the value. A negative TD error means that we overestimated it.

### 2. On-Policy Learning

SARSA uses the same policy for two jobs:
- **Behavior:** It selects the actions during episodes.
- **Target:** It gives the bootstrap value.

Thus SARSA learns $Q^{\pi_\varepsilon}$, not $Q^*$. The learned Q-values include the cost of exploration.

### 3. Bootstrapping Trade-off

Monte Carlo updates at the end of an episode. SARSA updates at every step, from estimated values:
- **Lower variance:** The target has one step of randomness, not a full episode.
- **Bias:** The target uses estimates, not true returns.

### 4. Learning Rate

- **Constant $\alpha$:** Tracks non-stationarity, but does not fully converge.
- **Decaying $\alpha$:** The Robbins-Monro conditions ($\sum \alpha = \infty$, $\sum \alpha^2 < \infty$) guarantee convergence.

### 5. Terminal States

When $s'$ is terminal, the target is only $r$. There is no future value to bootstrap from.

---

## SARSA vs Monte Carlo

| Aspect | SARSA | Monte Carlo |
|--------|-------|-------------|
| Update timing | Every step | End of episode |
| Bias | Yes (bootstrapping) | No |
| Variance | Lower | Higher |
| Works for | Continuing + episodic | Episodic only |
| Sample efficiency | Higher | Lower |

---

## Cliff Walking Example

Because SARSA is on-policy, it is safer in dangerous environments. Consider a cliff-walking problem:

```
Start → [ ][ ][ ][ ][ ][ ][ ][ ][ ][ ][ ] → Goal
        [C][C][C][C][C][C][C][C][C][C][C]  (Cliff: -100 reward)
```

- **SARSA:** Learns the safe path along the top. This path allows for random exploratory moves that can fall off the cliff.
- **Q-Learning:** Learns the optimal path along the cliff edge. This path is risky during exploration.

The policy that SARSA learns includes the effect of $\varepsilon$-greedy exploration.

---

## When to Use SARSA

**Strengths:**
- Safer in risky environments
- Includes the cost of exploration
- Learns online (updates at every step)

**Limitations:**
- Does not learn the optimal policy directly
- Performance depends on the exploration strategy

**Best for:** Problems where exploration has real costs (robotics, trading), or where the learned policy must stay safe with occasional random actions.

---

*Next: [Q-Learning](../q-learning). Learn the optimal policy directly with off-policy TD control.*
