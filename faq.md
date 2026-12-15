---
layout: default
mark: cup
title: Questions and contact
crumb: FAQ & contact
permalink: /faq/
no_story: true
stones:
  - title: "Common questions"
    sub: "the ones people ask first"
    href: "#questions"
    mark: stone
  - title: "About this site"
    sub: "your plan, and who made it"
    href: "#site"
    mark: book
  - title: "Get in touch"
    sub: "with David and the Star Raft Project"
    href: "#contact"
    mark: cup
---
These are the questions people ask me most often, gathered in one place. If yours isn’t here, [get in touch](#contact) - or open the **Coach** in the bottom right corner of any page, and it will walk you through the questions that fit where you are.

## Common questions {#questions}
{% assign groups = "exploring|ready|circle|challenge" | split: "|" %}
{%- for key in groups %}
{%- assign door = site.data.coach.doors | where: "key", key | first %}
{%- assign note = site.data.coach.door_notes[key] %}

### {{ door.label }}
{% for p in note.prompts %}
**{{ p.q }}**
{{ p.a }}{% if p.href %} [{{ p.label | default: "Read more" }}]({{ p.href | relative_url }}){% endif %}
{% endfor %}
{%- endfor %}

## About this site {#site}

**Does this site keep my plan?**
No. Nothing you type is sent anywhere, and the site keeps no copy. Your notes stay in your own browser while you work. Download the plan at the end of every planning session, and open it again at the next one.

**What does it cost?**
Nothing. Good Life Circles is freely shared, and meant to be paid forward. See the [credits and copyright]({{ '/credits/' | relative_url }}).

**Who made this?**
Good Life Circles is my work, built on a lifetime of learning from families, friends and [teachers]({{ '/teachers/' | relative_url }}). For a long time I called it the Star Raft - [here’s that story]({{ '/metaphor/' | relative_url }}). You can read more [about me]({{ '/about-david/' | relative_url }}).

## Get in touch {#contact}

The Star Raft Project is the home of this work. Its current website is [thestarraftproject.com](https://thestarraftproject.com/).

<div class="todo-box" role="note">
  <p><strong>For David to fill in:</strong> how you’d like people to reach you - an email address, a contact form, or a time for a call - and whether you’d like a link to the Ship’s Log on Substack here.</p>
</div>
