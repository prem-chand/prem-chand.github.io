---
title: "Deep Learning Optimizers Explained: SGD vs Adam vs AdamW"
description: "A practical, intuition-first guide to deep learning optimizers (SGD, Adam and AdamW), with comparisons and a decision flowchart."
date: 2025-01-18
categories:
  - Deep Learning
  - Machine Learning
tags:
  - optimization
  - sgd
  - adam
  - adamw
  - deep learning
  - neural networks
draft: false
---

Optimization algorithms drive deep learning. Their job is simple in principle but difficult in practice: minimize a loss function L(θ) by updating the parameters θ efficiently.

Your choice of optimizer has a strong effect on convergence speed, training stability and final generalization.

---

## 1. Stochastic Gradient Descent (SGD)

Stochastic gradient descent updates the parameters with a single sample or a mini-batch, not the full dataset.

### Update Rule

$$\theta_{t+1} = \theta_t - \eta \nabla L(\theta_t)$$

- **η**: learning rate  
- **∇L(θₜ)**: gradient of the loss at step *t*

### Intuition

Imagine that you walk down a mountain in fog. You can only feel the slope under your feet. Each step is cheap, noisy and imperfect, but over time you move downward.

**Pros**
- Very simple and memory efficient  
- Gradient noise can help escape shallow local minima  

**Cons**
- Slow convergence  
- Oscillations in narrow or ill-conditioned valleys  

---

## 2. Momentum and AdaGrad

Before the modern optimizers, two ideas changed SGD: inertia and adaptive learning rates.

### Momentum: Adding Inertia

Momentum accelerates SGD. It accumulates velocity in directions where the descent is consistent.

$$v_t = \beta v_{t-1} + \eta \nabla L(\theta_t)$$
$$\theta_{t+1} = \theta_t - v_t$$

Momentum damps oscillations and builds speed along stable descent directions, like a heavy ball that rolls downhill.

### AdaGrad: Per-Parameter Learning Rates

AdaGrad adapts the learning rate of each parameter from the history of its squared gradients.

$$G_t = G_{t-1} + (\nabla L(\theta_t))^2$$
$$\theta_{t+1} = \theta_t - \frac{\eta}{\sqrt{G_t + \epsilon}} \cdot \nabla L(\theta_t)$$

**Works well for**
- Sparse features  
- NLP and recommender systems  

**Limitation**
- The learning rates shrink monotonically and can become too small to make progress

---

## 3. RMSProp

AdaGrad's learning rates decay too quickly. RMSProp fixes this with an exponentially weighted moving average of the squared gradients.

$$s_t = \beta s_{t-1} + (1 - \beta)(\nabla L(\theta_t))^2$$
$$\theta_{t+1} = \theta_t - \frac{\eta}{\sqrt{s_t + \epsilon}} \cdot \nabla L(\theta_t)$$

**Common use cases**
- Reinforcement learning  
- Recurrent neural networks  
- Non-stationary or noisy objectives  

---

## 4. Adam (Adaptive Moment Estimation)

Adam combines the best ideas of momentum and RMSProp. It tracks the first and second moments of the gradients.

$$m_t = \beta_1 m_{t-1} + (1 - \beta_1)\nabla L(\theta_t)$$
$$v_t = \beta_2 v_{t-1} + (1 - \beta_2)(\nabla L(\theta_t))^2$$

Bias correction:

$$\hat{m}_t = \frac{m_t}{1 - \beta_1^t}, \quad \hat{v}_t = \frac{v_t}{1 - \beta_2^t}$$

Update rule:

$$\theta_{t+1} = \theta_t - \eta \cdot \frac{\hat{m}_t}{\sqrt{\hat{v}_t} + \epsilon}$$

**Practical note:** Adam converges quickly and is easy to tune. But it can generalize worse than SGD-based methods.

---

## 5. AdamW: Decoupled Weight Decay

AdamW fixes a subtle but important problem in Adam: weight decay must not be mixed with adaptive gradient scaling.

$$\theta_{t+1} = \theta_t - \eta \cdot \frac{\hat{m}_t}{\sqrt{\hat{v}_t} + \epsilon} - \eta \lambda \theta_t$$

AdamW decouples weight decay from the gradient update. This gives more predictable regularization.

**Best suited for**
- Transformers and LLMs  
- Vision Transformers (ViTs)  
- Large-scale foundation models  

---

## Optimizer Comparison

Adam and AdamW usually converge the fastest and the most smoothly.

SGD with momentum converges more slowly, but it often finds solutions that generalize better.

Vanilla SGD has high variance early in training. Momentum or a learning-rate schedule usually helps it.

---

## How to Choose an Optimizer

{{< mermaid >}}
flowchart TD
    A[Start] --> B{Very large model?<br/>Transformers / LLMs}
    B -->|Yes| C[AdamW]
    B -->|No| D{Sparse features?}
    D -->|Yes| E[AdaGrad / Adam]
    D -->|No| F{Non-stationary or RL?}
    F -->|Yes| G[RMSProp / Adam]
    F -->|No| H{Generalization priority?}
    H -->|Yes| I[SGD + Momentum]
    H -->|No| J[Adam]
{{< /mermaid >}}

---

## Cheat Sheet

- **AdamW**: Transformers, LLMs, ViTs
- **Adam**: Rapid prototyping and baseline training
- **SGD + Momentum**: Strongest generalization
- **RMSProp**: Reinforcement learning
- **AdaGrad**: Sparse or high-dimensional data

---

## Final Thoughts

Optimization is not only about speed. It also shapes training stability, robustness to noise and how well a model generalizes.

A practical workflow that often works:

1. Start with AdamW.
2. Tune the learning rate and weight decay.
3. If generalization matters most, switch to SGD + Momentum for final training.

The optimizer is not only a tool. It is a bias that you put on learning.

