---
title: "Model Predictive Control for Quadruped Locomotion"
description: "A practical, end-to-end guide to MPC for legged robots. It covers rigid body dynamics, contact scheduling, and Python implementation with MuJoCo."
date: 2025-06-01T10:00:00+00:00
draft: false
slug: "mpc-quadruped"
toc: true
categories:
  - Robotics
  - Control Systems
tags:
  - MPC
  - Quadruped
  - Legged Robotics
  - Optimization
  - Control Theory
  - Python
  - MuJoCo
---

Quadruped locomotion looks effortless in animals. In robots, it is a hard control problem. You cannot command the center of mass directly. You can only influence it through the ground reaction forces at the feet, and the feet can only push, never pull. This post is a practical guide to how we solve this problem.

## Prerequisites

This post assumes that you know:

- Python and NumPy
- Basic rigid body dynamics (forces, torques, inertia)
- Jacobians for robot kinematics
- A physics simulator (MuJoCo is preferred, but not required)

You do not need prior experience with MPC or legged robots.

<div class="github-callout">
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="20" height="20"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg>
  <span>Full Python implementation with MuJoCo:</span>
  <a href="https://github.com/prem-chand/QuadrupedMPC" target="_blank" rel="noopener">prem-chand/QuadrupedMPC</a>
</div>

---

## 1. Control Hierarchy Overview

The controller has three layers. Each layer runs at a different rate:

- MPC runs at ≈30–50 Hz. It decides the ground reaction forces.
- Torque computation runs at 500 Hz–1 kHz. It converts these forces into joint torques.
- Swing leg control runs at ≈1 kHz. It moves the feet during flight phases.

```
        Model Predictive Control (≈ 30–50 Hz)
        → decides desired ground reaction forces

        Torque Computation / WBC (≈ 500 Hz–1 kHz)
        → converts forces into joint torques

        Swing Leg Control (≈ 1 kHz)
        → moves feet when they are not in contact
```

> MPC does not output joint torques.
> It outputs forces at the feet.

---

## 2. Gait Scheduling

MPC does not see legs. It sees only force variables. A binary contact schedule $c_i(k) \in \{0,1\}$ enables or disables each force variable. A gait defines this schedule.

In a trot, the legs of each diagonal pair share the same phase, and the two pairs alternate:

```
FL: 0.0
FR: 0.5
RL: 0.5
RR: 0.0
```

MPC receives this schedule as a known input.

<!-- ![Image](https://media.springernature.com/lw1200/springer-static/image/art%3A10.1038%2Fs41598-024-84060-5/MediaObjects/41598_2024_84060_Fig6_HTML.png) -->

---

## 3. MPC Formulation

### 3.1 State Vector

We use a centroidal model. This model looks at the robot's mass distribution, not at the individual joints.

The state vector has 12 dimensions:

```
x = [ p, θ, v, ω ]
```

Where:

- `p` : CoM position (world frame)
- `θ` : roll, pitch, yaw
- `v` : linear velocity
- `ω` : angular velocity

This abstraction is intentional. MPC does not care how the joints move. It cares only about how the forces move the body.

---

### 3.2 Centroidal Dynamics

The continuous-time dynamics are:

```
ṗ = v
θ̇ ≈ ω
v̇ = (1/m) Σ F_i + g
ω̇ = I_w⁻¹ (Σ (r_i × F_i) − ω × (I_w ω))
```

Where:

- `F_i` are the ground reaction forces
- `r_i` is the vector from the CoM to the foot contact
- `I_w = R I_b Rᵀ` is the world-frame inertia tensor. We rotate it at each step from the constant body-frame inertia `I_b`.
- The `ω × (I_w ω)` term is the gyroscopic correction. It vanishes when we linearize around `ω = 0`, so it does not appear in the MPC matrices (see Appendix A.3).

These are the standard Newton–Euler equations.

![Image](https://www.researchgate.net/publication/371684817/figure/fig3/AS%3A11431281168765950%401687144641740/The-centroidal-dynamics-model-assumes-that-the-robot-is-a-single-rigid-body-with-massless.png)

---

### 3.3 Linearization

The true dynamics are nonlinear. MPC handles this. It linearizes the dynamics around the current state.

The linearization assumes that:

- The roll and pitch angles are small.
- Yaw is handled separately.
- The contact positions are known.

After linearization and discretization, the dynamics are:

```
x_{k+1} = A x_k + B u_k + c
```

Here, `c = Δt g̃` is the gravity feedforward offset, and `g̃` is the gravity vector lifted to 12D (see Appendix A.5).

This approximation is valid because:

- MPC is solved again every few milliseconds.
- Errors do not accumulate for long.

---

### 3.4 Cost Function

The quadratic cost over a horizon of `N` steps is:

```
J = (1/2) Σ [ (x_k − x_ref)ᵀ Q (x_k − x_ref) + u_kᵀ R u_k ]
```

The two weights have these roles:

- `Q` sets how much we care about tracking the motion.
- `R` sets how much we penalize large forces.

If `Q` is too large, the forces chatter. If `R` is too large, the response is sluggish.

---

### 3.5 Constraints

The problem has these physical constraints:

- **Contact schedule:** only the stance legs apply force.
- **Friction pyramid:**

  ```
  |F_x| ≤ μ F_z
  |F_y| ≤ μ F_z
  F_z ≥ 0
  ```

The MPC output is the desired ground reaction forces over the horizon.

---

## 4. Coordinate Frames

Many controllers become unstable not because the math is wrong, but because a vector is in the wrong frame.

We use three frames:

| Frame | Description            | Why              |
|-------|------------------------|------------------|
| World | Fixed, gravity aligned | Global reference |
| Body  | Rotates with robot     | Sensors, inertia |
| Yaw   | Rotates only about z   | MPC linearity    |

![Image](https://dev.bostondynamics.com/_images/spotframes.png)

A common method is:

- Rotate the velocities into the yaw frame before you give them to MPC.
- Rotate the forces back after MPC solves.

This keeps the physical meaning and keeps the math simple.

---

## 5. Torque Computation (Jacobian Transpose Control)

MPC gives the desired ground reaction forces (GRFs). From these, we compute the joint torques. This implementation uses Jacobian Transpose (JT) Control:

```text
τ = − Jᵀ F_GRF + qfrc_bias
```

Here, `J` is the foot Jacobian ($\partial p_{\text{foot}} / \partial q$). It maps joint velocities to foot-tip velocities. Thus its transpose maps forces at the foot to equivalent joint torques.

The minus sign has these causes:

- `F_GRF` is the force that the ground applies on the body (upward).
- The joint torques must push against the ground (downward reaction), so the sign flips.
- If you use a body Jacobian instead, the sign flips a second time. This is a common source of sign-flip bugs.

In MuJoCo, `qfrc_bias` contains the gravity and Coriolis effects. When you add it, you get gravity compensation without an explicit model of the full dynamics.

This layer is instantaneous. It has no prediction and no horizon. It only enforces physics at the current instant.

> **JT Control and full WBC:** This post implements JT Control. It is sufficient for the centroidal abstraction that this MPC uses. Full Whole Body Control (WBC) solves a secondary QP with the full rigid body dynamics $M(q)\ddot{q} + C + G = S^\top\tau + J^\top F$. This QP gives dynamically consistent joint accelerations and contact forces at the same time. Full WBC is more accurate, but it is much more expensive to implement. JT Control runs at 500 Hz–1 kHz. Full WBC implementations usually target the same rate, but each cycle needs much more computation.

---

## 6. Swing Leg Control

Swing leg control is a kinematic problem, not a force problem.

### 6.1 Raibert Heuristic

The target foot placement is:

```
p_target = p_nominal + v·T_stance/2 + K (v − v_cmd)
```

Here, `T_stance` is the stance duration: the time that the foot is on the ground. It is not the swing time or the full gait period. The `v·T_stance/2` term places the foot at the point where the CoM will be at mid-stance. This minimizes the net horizontal impulse. If you use the full gait period here, the placement is too large, and the robot becomes unstable at higher speeds.

> Anchor the target to a nominal stance location, not to the liftoff position.

If you anchor the target to the liftoff position, drift accumulates and the robot becomes unstable.

---

### 6.2 Trajectory Generation

We use a cubic Bézier curve to generate a smooth swing trajectory. The trajectory has:

- Zero velocity at liftoff
- Zero velocity at touchdown
- Fixed swing height

![Image](https://www.researchgate.net/publication/381417059/figure/fig1/AS%3A11431281390879366%401745300148350/Bezier-curve-green-to-implement-the-support-and-swing-phases-during-the-step-of-a-leg.tif)

---

### 6.3 Cartesian PD

A Cartesian PD controller runs at a high rate (~1 kHz):

```
F = Kp (p_des − p) + Kd (v_des − v)
```

We freeze the swing targets at the start of the swing. This prevents oscillations in mid-air.

---

## 7. Tuning Lessons

The `Q/R` ratio is the main tuning parameter. A large `Q/R` gives aggressive correction, but the forces chatter. A small `Q/R` gives smooth but unresponsive behavior. An exponential moving average on the output forces reduces chatter, but it adds lag. Tune the ratio and the filter together.

### Foot Placement Bug

Symptom: the legs drift inward, and the robot collapses laterally.

Signal: asymmetric lateral GRFs.

Root cause: the foot targets were anchored to the hip frame.

Fix: anchor the foot targets to the nominal stance frame.

The logs showed this faster than intuition did.

---

## 8. Results

- Stable standing
- Clean trot
- Roll angle reduced by >50%
- Foot placement converges to the targets


It is important to show the "before" state too. Stability takes work.

---

## 9. What's Next

Possible extensions:

- Sparse MPC for longer horizons
- Contact estimation from force sensors
- Terrain-aware foot placement
- Real-time QP solvers (OSQP, qpSWIFT)

Each extension improves performance, robustness, or scalability, but rarely all three at once.

---

## Closing Thoughts

No single clever algorithm controls quadruped locomotion.
Stable locomotion comes from clear abstractions, respect for physics, and very careful handling of coordinate frames.

If this post saves you a week of debugging lateral collapse, it has done its job.

---

## Appendix A: MPC Mathematics

This appendix derives the MPC formulation that the main article uses.
It states all assumptions explicitly.

---

## A.1 Modeling Assumptions

We use a centroidal rigid body model with these assumptions:

1. The robot is a single rigid body with mass $m$ and inertia $I$.
2. Contacts occur at known foot locations.
3. The roll and pitch angles are small.
4. Contacts are known in advance from the gait scheduler.
5. Forces are piecewise constant over each MPC timestep.

This model ignores joint dynamics completely. This abstraction is intentional.

---

## A.2 State and Input Definitions

### State Vector

The state is 12-dimensional:

$$
x =
\begin{bmatrix}
p \\
\theta \\
v \\
\omega
\end{bmatrix}
\in \mathbb{R}^{12}
$$

Where:

- $p \in \mathbb{R}^3$: center of mass position (**world frame**)
- $\theta = [\phi,\ \vartheta,\ \psi]^\top$: roll ($\phi$), pitch ($\vartheta$), yaw ($\psi$)
- $v \in \mathbb{R}^3$: linear velocity
- $\omega \in \mathbb{R}^3$: angular velocity

---

### Control Input

The control input is the concatenation of the ground reaction forces at all feet:

$$
u =
\begin{bmatrix}
F_1 \\
F_2 \\
F_3 \\
F_4
\end{bmatrix}
\in \mathbb{R}^{12}
$$

Each $F_i \in \mathbb{R}^3$ is expressed in the world frame.

If a foot is in swing, a constraint sets its force to zero.

---

## A.3 Continuous-Time Dynamics

### Translational Dynamics

$$\begin{aligned} \dot{p} &= v \\ \dot{v} &= \frac{1}{m} \sum_{i=1}^{4} F_i + g \end{aligned}$$

Where $g = [0,\ 0,\ {-9.81}]^\top \in \mathbb{R}^3$ is the gravitational acceleration. Section A.5 shows how it lifts to the full 12D state.

---

### Rotational Dynamics

$$\dot{\theta} = T(\theta)\,\omega$$

Here, $T(\theta)$ is the Euler-angle-to-angular-velocity mapping. For small roll and pitch, this mapping becomes simpler (see A.4).

The complete Newton–Euler rotational equation, including the gyroscopic term, is:

$$\dot{\omega} = I_w^{-1} \left(\sum_{i=1}^{4} (r_i \times F_i) - \omega \times (I_w\,\omega)\right)$$

Where:

- $r_i = p_{\text{foot},i} - p_{\text{CoM}}$
- $I_w = R\,I_b\,R^\top$ is the world-frame inertia tensor. We construct it at each MPC step from the body-frame inertia $I_b$ and the current rotation matrix $R$. The body inertia $I_b$ is constant, but $I_w$ is not.
- The gyroscopic term $\omega \times (I_w\,\omega)$ is nonlinear. It vanishes when we linearize around $\omega_0 = 0$, so it does not appear in $A_c$.

---

## A.4 Linearization

We linearize about the current state $x_0$ and the nominal input $u_0$.

We write the dynamics compactly as:

$$\dot{x} = f(x, u)$$

The first-order Taylor expansion is:

$$\dot{x} \approx A_c (x - x_0) + B_c (u - u_0) + f(x_0, u_0)$$

Where:

$$
A_c = \left.\frac{\partial f}{\partial x}\right|_{x_0,u_0},
\quad
B_c = \left.\frac{\partial f}{\partial u}\right|_{x_0,u_0}
$$

---

### Structure of $A_c$

$$
A_c =
\begin{bmatrix}
0 & 0 & I & 0 \\
0 & 0 & 0 & R_z(\psi) \\
0 & 0 & 0 & 0 \\
0 & 0 & 0 & 0
\end{bmatrix}
$$

This structure shows that:

- Position is the integral of velocity.
- Euler angle rates relate to angular velocity through $R_z(\psi)$ (see below).
- Linear and angular accelerations depend only on forces. This uses two approximations (see below).

**Yaw rotation block.** The exact kinematic relation is $\dot{\theta} = T(\theta)\,\omega$. For small roll $\phi \approx 0$ and pitch $\vartheta \approx 0$, $T(\theta)$ reduces to $R_z(\psi)$: the $3\times 3$ rotation about the world $z$-axis by the current yaw angle. If you use the identity $I$ here instead, MPC predicts incorrect orientation trajectories for any heading other than $\psi = 0$.

**Lever-arm approximation (Convex MPC).** The true $\frac{\partial\dot{\omega}}{\partial p}$ block is not zero. Because $r_i = p_{\text{foot},i} - p_{\text{CoM}}$ depends on $p$, the analytical Jacobian contains a term proportional to $I_w^{-1}\sum F_{i,0}^\times$. Convex MPC (as in the MIT Cheetah 3 formulation) drops this term intentionally. It evaluates $r_i$ on the reference trajectory, not at the current state. This keeps the prediction model affine in the state and the QP convex. Thus the zero block in the bottom-left $3\times3$ position is an approximation, not an exact result.

---

### Structure of $B_c$

$$
B_c =
\begin{bmatrix}
0 \\
0 \\
\frac{1}{m}[\,I_3 \mid I_3 \mid I_3 \mid I_3\,] \\
I_w^{-1}[\,r_1^\times \mid r_2^\times \mid r_3^\times \mid r_4^\times\,]
\end{bmatrix}
$$

Here, $r^\times$ is the skew-symmetric cross-product matrix.

---

## A.5 Discretization

Gravity must enter the full 12-dimensional state equation as a lifted vector. We define:

$$\tilde{g} = \begin{bmatrix} 0_{3\times1} \\ 0_{3\times1} \\ g \\ 0_{3\times1} \end{bmatrix} \in \mathbb{R}^{12}$$

where $g = [0,\ 0,\ {-9.81}]^\top$ is the 3D gravitational acceleration. Gravity drives only the linear velocity block. The position, orientation, and angular velocity blocks are zero.

With forward Euler and a timestep $\Delta t$:

$$x_{k+1} = x_k + \Delta t \,(A_c x_k + B_c u_k + \tilde{g})$$

This gives:

$$x_{k+1} = A\, x_k + B\, u_k + c$$

With:

$$A = I + \Delta t\, A_c, \quad B = \Delta t\, B_c, \quad c = \Delta t\, \tilde{g}$$

Forward Euler is first-order accurate. It is sufficient at the short timesteps used here ($\Delta t \approx 20$–$33\ \text{ms}$). But over long horizons, it can accumulate drift in the rotational states. Production implementations such as MIT Cheetah 3 use Zero-Order Hold (ZOH) or the matrix exponential $A = e^{A_c \Delta t}$. These methods give better accuracy at larger timesteps.

---

## A.6 MPC Horizon Stacking

Over a horizon of length $N$:

$$
X =
\begin{bmatrix}
x_1 \\
x_2 \\
\vdots \\
x_N
\end{bmatrix},
\quad
U =
\begin{bmatrix}
u_0 \\
u_1 \\
\vdots \\
u_{N-1}
\end{bmatrix}
$$

The stacked dynamics become:

$$X = \mathcal{A}\, x_0 + \mathcal{B}\, U + \mathcal{C}$$

Here, $\mathcal{A}$ and $\mathcal{B}$ are block matrices built from $A$ and $B$.

---

## A.7 Cost Function

The quadratic objective is:

$$
J =
\frac{1}{2}\sum_{k=0}^{N-1}
\Bigl[(x_k - x_k^{\text{ref}})^\top Q\, (x_k - x_k^{\text{ref}})
+
u_k^\top R\, u_k\Bigr]
$$

In stacked form:

$$J = \frac{1}{2} U^\top H U + f^\top U$$

Where:

$$H = \mathcal{B}^\top \bar{Q}\, \mathcal{B} + \bar{R}$$

$$f = \mathcal{B}^\top \bar{Q}\, (\mathcal{A}\, x_0 + \mathcal{C} - X_{\text{ref}})$$

The $\mathcal{C}$ term holds the accumulated effect of gravity over the horizon. If you omit it, the QP loses the gravity feedforward. The solver must then rely only on the feedback weights to keep the robot standing.

This is a convex quadratic program.

---

## A.8 Constraints

### Contact Constraints

For each foot $i$:

$$F_i = 0 \quad \text{if foot } i \text{ is in swing}$$

---

### Friction Pyramid

For stance feet:

$$|F_x| \le \mu F_z$$

$$|F_y| \le \mu F_z$$

$$F_z \ge 0$$

These constraints are linear, so they are compatible with QP solvers.

> **Flat-ground assumption.** These inequalities are in the world frame. They assume that the contact normal is aligned with world $\hat{z}$. This is valid on flat, level terrain. On inclined or rough surfaces, you must transform $F_i$ into the local contact frame with the surface normal rotation before you apply the friction limits. If you do not, the constraints either over-restrict valid forces or permit slip.

---

## A.9 Final MPC Problem

The complete optimization problem is:

$$
\begin{aligned}
\min_U \quad & \frac{1}{2} U^\top H U + f^\top U \\
\text{s.t.} \quad
& G U \le h \\
& A_{\text{eq}}\, U = b_{\text{eq}}
\end{aligned}
$$

We solve this problem at every control cycle.

We apply only the first control input, $u_0^*$.
At the next timestep, we shift the horizon and solve the problem again.
