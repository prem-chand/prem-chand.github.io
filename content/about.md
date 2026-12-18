---
title: "About"
description: "Prem Chand leads the controls team at Strider Robotics: RL locomotion, perceptive locomotion, actuator system identification and safe deployment on legged robots"
---

<img src="/images/profile.jpg" alt="Prem Chand" class="profile-photo profile-photo-about" width="200" height="250" decoding="async">

I lead the controls team at [Strider Robotics](https://www.strider-robotics.in/) in Bengaluru, India, and have done so since January 2025. We train reinforcement learning locomotion policies in simulation and deploy them on Strider's legged robots, including mule2, mule3 and R1. A policy that walks well in Isaac Lab often falls the first time it meets real friction, backlash and motor heat. Most of my work is to close that gap.

## What I Work On

- **RL locomotion on hardware:** PPO policies trained in Isaac Lab, running at 50 Hz on the robot, on stairs, slopes and rough terrain.
- **Perceptive locomotion:** depth and proprioception fused into world-model features, with a JEPA-style latent world model, running on mule2 and mule3.
- **Sim-to-real:** actuator system identification (PACE, CMA-ES), learned actuator networks and domain randomization.
- **Test rigs and safe deployment:** a dual-actuator dynamometer, a validation gate before each hardware run, hardware replay, and a thermal reward that cut the peak motor temperature rise by 20%.
- **The team:** code review, sprint planning, hiring, and mentoring engineers into subsystem ownership.

The [work page](/work/) has more detail. Outside work, I build [robot-playground](https://github.com/prem-chand/robot-playground), a MuJoCo simulation platform for wheeled, legged and arm robots.

## Background

I earned my Master's in Mechanical Engineering from the University of Delaware, in the [Dynamic Robot Autonomy Interaction and Locomotion (DRAIL) Lab](https://sites.udel.edu/poulakas/) under Prof. Ioannis Poulakakis. My research was on bipedal robots that adapt their gait while they walk. The robot switches strategies mid-stride when it meets unknown payloads and disturbances. This work led to papers at ICRA 2020 and RA-L 2022. Before graduate school, I did a B.Tech in Mechanical Engineering at IIT Bombay. Then I worked for a year as an actuarial analyst in Mumbai, and decided that robots were more interesting than loss reserves.

## This Site

I use this site to share my work and technical notes. Most posts are about optimization, control theory and robotics. The site is built with [Hugo](https://gohugo.io) and hosted on GitHub Pages.
