---
title: "About"
description: "Prem Chand leads the controls team at Strider Robotics, working on reinforcement learning for legged robots and the sim-to-real gap"
---

<img src="/images/profile.jpg" alt="Prem Chand" class="profile-photo profile-photo-about" width="200" height="250" decoding="async">

I lead the controls team at [Strider Robotics](https://www.strider-robotics.in/) in Bengaluru, India, Our small team makes reinforcement learning work on real legged robots, not only in simulation. A policy that walks well in Isaac Lab often falls the first time it meets real friction, backlash and motor heat. Most of my work is to close that gap. We characterize actuators, randomize what we cannot model well, and build the test rigs and pipelines that tell us if a policy is ready for hardware.

## Background

I earned my Master's in Mechanical Engineering from the University of Delaware, working in the [Dynamic Robot Autonomy Interaction and Locomotion (DRAIL) Lab](https://sites.udel.edu/poulakas/) under Prof. Ioannis Poulakakis. My thesis work was on bipedal robots that adapt their gait while they walk. The robot switches strategies mid-stride when it meets unknown payloads and disturbances. This work led to papers at ICRA and RA-L. Before graduate school, I did a B.Tech in Mechanical Engineering at IIT Bombay. Then I worked for a year as an actuarial analyst in Mumbai, and decided that robots were more interesting than loss reserves.

## Interests

Most of my work comes back to three topics:

- **RL that works on real hardware:** training a policy is not the hard part. The hard part is all the work between a good simulation result and a robot you can trust on stairs.
- **Legged locomotion**, bipedal and quadrupedal: gait design, balance recovery, and what changes when a robot must react to terrain it has not seen before.
- **Instrumentation and test infrastructure:** dynamometers, replay pipelines, and the plain engineering work that turns a fleet of robots into a dataset.

## This Site

I use this site to share technical notes and ideas. Most posts are about optimization, control theory and robotics. The site is built with [Hugo](https://gohugo.io) and hosted on GitHub Pages.
