---
wayfinder: mystep
layout: default
mark: lantern
illo: first-steps
title: Each person’s step, and the next meeting
crumb: Step 8
permalink: /plan/first-steps/
step: 8
stones:
- title: Each person's step
  sub: in the Wayfinder
  href: /journey/
  mark: book
- title: Meeting agendas
  sub: what each meeting covers
  href: /manual/agendas/
  mark: book
- title: Keeps everyone in touch
  sub: the Radio Operator
  href: /roles/sharing/
  mark: wave
workbook:
  title: 'Step 8: Each person’s step, and the next meeting'
  intro: Anything you write here also fills in the same part of the planner, so you can work step by step or all at once.
  substeps:
  - id: each
    title: Each person's first step
    say: >-
      Before we leave, **each person declares their own first step** - out loud, to the circle. Small is
      fine. Said out loud, it's a promise to each other.
    prompts:
    - k: each
      ask: "What is each person’s own first step?"
      icon: foot
      label: Our first steps, as we said them
      hint: Name, and what they'll do. If they're already beside each name in the planner, there's no need to write them again.
  - id: meeting
    title: The next meeting
    say: >-
      **Set the date and time for the next meeting.** Meet at least once a month, and keep the work going
      in between.
    prompts:
    - k: next
      icon: cup
      plan: steps.nextMeeting
      type: datetime-local
      label: Next meeting
    - k: where
      ask: "Where will we meet, and who’s hosting?"
      icon: house
      label: Where, and who’s hosting?
      rows: 2
  - id: around
    title: Coming back around
    say: >-
      At the next meeting we'll check in on where we thought we'd be by now, celebrate what's done, and
      adjust our course.
    prompts:
    - k: celebrate
      icon: hearts
      label: What will we celebrate first, next time?
      rows: 2
  checks:
  - k: each
    label: Each person has declared their own first step
  - k: date
    label: The next meeting is set
    auto: nextmeeting
  - k: host
    label: Someone is hosting, and everyone knows where
  - k: record
    label: Someone is keeping the record and will share it
  - k: celebrate
    label: We'll start next time by celebrating what got done
---
<p class="step-kicker">Step 8 of 8 · each of us, and when</p>

Before we leave, each of us says what we'll do, and we set the next meeting. That's how the circle keeps going.
