---
title: "Primal-Dual Predictor-Corrector Interior Point Method for Batched Quadratic Programming"
description: "A comprehensive walkthrough of the Mehrotra Predictor-Corrector IPM for solving batched QP problems, covering KKT conditions, Newton steps, and Schur complement factorization."
date: 2025-03-23T10:00:00+00:00
draft: false
slug: "qp-interior-point"
categories:
  - Optimization
  - Control Systems
tags:
  - Quadratic Programming
  - Interior Point Method
  - KKT Conditions
  - Optimization
  - Numerical Methods
  - Control Theory
---

This post explains how to solve a batch of Quadratic Programming (QP) problems with a Primal-Dual Predictor-Corrector Interior Point Method (IPM).

The method starts from an inequality-constrained QP and adds slack variables. Slack variables convert inequality constraints into equality constraints. In some contexts, this simplifies the structure of the problem and makes it easier to handle.

## Problem Statement

The QP is: <br />
**Objective**: Minimize $f(x)= \frac{1}{2} x^T Q x + c^T x$ <br />
**Constraints**: $Ax \leq b$ <br />
where:
* $x \in \mathbb{R}^n$: decision variable, <br />
* $Q \in \mathbb{R}^{n \times n}$: positive semi-definite quadratic cost matrix, <br />
* $c \in \mathbb{R}^n$: linear cost vector, <br />
* $A \in \mathbb{R}^{m \times n}$: constraint matrix, <br />
* $b \in \mathbb{R}^m$: constraint right-hand side.

Here, $Q$ is a symmetric positive definite matrix, $x$ and $c$ are vectors, $A$ is a matrix, and $b$ is a vector.

## Reformulation with Slack Variables
To handle the inequality $Ax \leq b$, add a vector of slack variables $s \geq 0$. The slack $s$ is the gap between $Ax$ and $b$. The inequality becomes an equality: <br />
$Ax+s=b$ <br />
$s \geq 0$

The reformulated problem is: <br />
**Objective**: Minimize $\frac{1}{2} x^T Q x + c^T x$ <br />
**Equality constraints**: $Ax + s = b$ <br />
**Non-negativity constraints**: $s \geq 0$

The optimization is now over both $x$ and $s$. An equality plus a bound on $s$ replaces the inequality.

## Algorithm: Primal-Dual Predictor-Corrector IPM
The algorithm is a Primal-Dual Predictor-Corrector Interior Point Method, a variant of the Mehrotra Predictor-Corrector algorithm. It solves the KKT optimality conditions iteratively. The predictor and corrector steps balance feasibility and optimality.

**KKT Conditions** <br />
The KKT conditions for the QP are:
* Primal feasibility: $Ax + s = b$,
* Dual feasibility: $Qx + c + A^T \lambda = 0$,
* Complementary slackness: $s_i \lambda_i = 0 ~\forall i$ (relaxed to $s_i \lambda_i = \mu$ in the IPM, where $\mu$ is the barrier parameter).

The algorithm approximates these conditions with the barrier parameter $\mu$. The iterations drive $\mu$ to zero.

**Newton's Method**
   These conditions are a nonlinear system in $x$, $s$, and $\lambda$. Newton's method solves this system iteratively. The residuals are: <br />
   * Primal residual: $r_b = Ax + s - b $<br />
   * Dual residual: $r_d = Qx + c + A^T \lambda $<br />
   * Complementary slackness residual: $r_{sy} = S \lambda$<br />
   * Duality gap: $\rm{gap} = \Sigma_i s_i \lambda_i$
   * Barrier parameter: $\mu = \frac{\rm{gap}}{m}$

   The goal is $r_d = 0$, $r_b = 0$, $r_{sy} = 0$. Linearize the system around the current point $(x, \lambda)$ and compute the Newton step $(\Delta x, \Delta \lambda)$: <br />

   $$\begin{bmatrix}
   Q & A^\top \\
   A & -S \Lambda^{-1}
   \end{bmatrix}
   \begin{bmatrix}
   \Delta x \\
   \Delta \lambda
   \end{bmatrix}=
   \begin{bmatrix}
   -r_d \\
   -r_b + r_{sy} \Lambda^{-1}
   \end{bmatrix},$$

   where:
   $\Lambda = \text{diag}(\lambda)$,
   $S = \text{diag}(s)$.

   The solve uses the Schur complement:
   * Cholesky factorization: $Q = LL^T$<br />
   * Intermediate solve: $X = Q^{-1} A^T$ (with the Cholesky factor)<br />
   * Right-hand side: $z = -Q^{-1} r_d$<br />
   * Schur complement: $M = A Q^{-1} A^T + D_{\rho}$<br />

  **Predictor Step**<br />
  Solve the system for $(\Delta x, \Delta \lambda)$ with the Cholesky factorization of $M$.
