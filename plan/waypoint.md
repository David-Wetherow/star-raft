---
wayfinder: when
layout: default
mark: path
illo: waypoint
title: Envision a waypoint
crumb: Step 2
permalink: /plan/waypoint/
step: 2
stones:
- title: Capture the vision
  sub: step 1
  href: /plan/vision/
  mark: sun
- title: The planner
  sub: write it all down
  href: /journey/
  mark: book
workbook:
  title: 'Step 2: Envision a waypoint'
  intro: Anything you write here also fills in the same part of the planner, so you can work step by step or all at once.
  substeps:
  - id: when
    title: Choose the date
    say: >-
      A year is often about right: far enough ahead to make some real progress, near enough that we can
      see it from here.
    prompts:
    - k: date
      plan: future.date
      type: date
      label: By when?
  - id: picture
    title: Describe it as if it has already happened
    say: >-
      Imagine we're already there, and tell it in the present tense. Then ask the questions that make it
      real: **"That's great! How did that happen?" "What made that possible?" "Who helped?"**
    prompts:
    - k: picture
      ask: "What does the waypoint look like, told as if it has already happened?"
      icon: path
      plan: future.picture
      label: Describe it as if it has already happened
      hint: “That’s great! How did that happen? Who helped?”
      rows: 5
  - id: possible
    title: Positive, and possible
    say: >-
      This isn't the whole dream. It's a waypoint on the way towards it. Look at it together and ask: is it
      positive? Is it possible? Would the person at the center be glad to arrive here?
    prompts:
    - k: possible
      label: Does everyone agree it's positive and possible? What would make it more so?
      rows: 2
  checks:
  - k: date
    label: We chose a date far enough ahead for real progress
  - k: present
    label: We described it in the present tense, as if it's already happened
  - k: how
    label: We asked “How did that happen?” and “Who helped?”
  - k: possible
    label: Everyone agrees it's positive and possible
---
<p class="step-kicker">Step 2 of 8 · a positive, possible future</p>

Pick a time far enough ahead to make some real progress, and imagine we're already there. This is our waypoint: not the whole dream, but a positive, possible future the circle can see and travel towards.
